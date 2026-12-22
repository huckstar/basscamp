// Single-target UMX-HQ inference for a dedicated Web Worker. No OS calls,
// heap allocation, external libraries, microphone handling or file access.
// The static workspace supports a bounded overlapping block of stereo audio.
#include <wasm_simd128.h>
#include <stdint.h>
#define N 4096
#define HOP 1024
#define BINS (N/2+1)
#define IN 1487
#define FRAMES 512
#define CHUNK ((FRAMES-1)*HOP+N)
#define OUT 4128
#define TOTAL (2*IN*512 + 6*768*1024 + 1024*512 + 512*OUT)
#define PARAMS (2*IN+1+2*(512+6144+512+OUT))
#define BYTES (TOTAL+4*PARAMS)
#define EXPORT __attribute__((visibility("default")))
#define ALIGNED __attribute__((aligned(16)))
typedef struct { const float *bias, *weight; int width, height; } matrix;

static unsigned char packed[BYTES] ALIGNED;
static float expanded[TOTAL] ALIGNED;
static matrix input, layers[6], post, output;
static float *mean, *scale;
static float features[FRAMES][512] ALIGNED;
static float h1[FRAMES][512] ALIGNED, h2[FRAMES][512] ALIGNED;
static float spectral[FRAMES][BINS*2] ALIGNED;
static float block[2][CHUNK] ALIGNED, result[2][CHUNK] ALIGNED;
static float real[FRAMES][2][BINS], imaginary[FRAMES][2][BINS];
static float tx[N], ty[N], window[N], c[N/2], s[N/2];
static int reverse[N];

EXPORT unsigned char *model_bytes(void){ return packed; }
EXPORT int model_size(void){ return BYTES; }
EXPORT float *spec(void){ return spectral[0]; }
EXPORT float *source(int ch){ return block[ch]; }
EXPORT float *target(int ch){ return result[ch]; }
EXPORT float *cosines(void){ return c; }
EXPORT float *sines(void){ return s; }

static void unpack(matrix *m, int width, int height, unsigned char **q, float **storage){
  const float *bias=(const float *)*q;
  const float *gain=bias+height;
  const int8_t *data=(const int8_t *)(gain+height);
  m->bias=bias; m->width=width; m->height=height; m->weight=*storage;
  for(int r=0;r<height;r+=32) {
    for(int i=0;i<width;i++) {
      for(int j=0;j<32;j++) (*storage)[j]=gain[r+j]*data[j];
      data+=32;
      *storage+=32;
    }
  }
  *q=(unsigned char *)data;
}

EXPORT int initialize(void){
  if(packed[0]!='U'||packed[1]!='M'||packed[2]!='X'||packed[3]!='1')return 0;
  mean=(float *)(packed+4);
  scale=mean+IN;
  unsigned char *q=(unsigned char *)(scale+IN);
  float *storage=expanded;
  unpack(&input,2*IN,512,&q,&storage);
  for(int n=0;n<6;n++)unpack(layers+n,768,1024,&q,&storage);
  unpack(&post,1024,512,&q,&storage);
  unpack(&output,512,OUT,&q,&storage);
  for(int k=0;k<N;k++){
    window[k]=.5f+(k>=N/2?.5f:-.5f)*c[k%(N/2)];
    int rev=0;
    for(int i=k,j=0;j<12;j++,i>>=1)rev=rev*2+(i&1);
    reverse[k]=rev;
  }
  return q==packed+BYTES&&storage==expanded+TOTAL;
}

// 32 independent output lanes per iteration. Reusing one broadcast for
// eight vector products makes the dense layers efficient on mobile CPUs.
static inline void multiply(const matrix *m,const float *x,float *out){
  const float *w=m->weight;
  for(int row=0;row<m->height;row+=32){
    v128_t a[8];
    #pragma clang loop unroll(full)
    for(int k=0;k<8;k++)a[k]=wasm_v128_load(m->bias+row+4*k);
    for(int i=0;i<m->width;i++){
      v128_t v=wasm_f32x4_splat(x[i]);
      #pragma clang loop unroll(full)
      for(int k=0;k<8;k++)a[k]=wasm_f32x4_add(a[k],wasm_f32x4_mul(v,wasm_v128_load(w+4*k)));
      w+=32;
    }
    #pragma clang loop unroll(full)
    for(int k=0;k<8;k++)wasm_v128_store(out+row+4*k,a[k]);
  }
}
static inline float activation(float x){
  float u=x*x;
  float a=x*(135135.f+u*(17325.f+u*(378.f+u)));
  float b=135135.f+u*(62370.f+u*(3150.f+u*28.f));
  return x>4.95f?1.f:x< -4.95f?-1.f:a/b;
}
static inline float sigmoid(float x){return .5f+.5f*activation(.5f*x);}

static void recurrent(float (*from)[512], float (*to)[512], int layer,int count){
  float xy[768],cell[256],gate[1024];
  for(int d=0;d<2;d++){
    for(int j=0;j<256;j++){xy[j+512]=0;cell[j]=0;}
    for(int f=0;f<count;f++){
      int t=d?count-f-1:f;
      for(int j=0;j<512;j++)xy[j]=from[t][j];
      multiply(layers+2*layer+d,xy,gate);
      // ONNX gate order is input, output, forget, cell.
      for(int j=0;j<256;j++){
        cell[j]=sigmoid(gate[j+512])*cell[j]+sigmoid(gate[j])*activation(gate[j+768]);
        xy[j+512]=to[t][j+d*256]=sigmoid(gate[j+256])*activation(cell[j]);
      }
    }
  }
}
EXPORT void predict(int frames){
  float x[2*IN],z[1024],y[512],mask[OUT];
  for(int t=0;t<frames;t++){
    for(int ch=0;ch<2;ch++)for(int k=0;k<IN;k++)
      x[ch*IN+k]=(spectral[t][ch*BINS+k]+mean[k])*scale[k];
    multiply(&input,x,features[t]);
    for(int k=0;k<512;k++)features[t][k]=activation(features[t][k]);
  }
  recurrent(features,h1,0,frames);
  recurrent(h1,h2,1,frames);
  recurrent(h2,h1,2,frames);
  for(int t=0;t<frames;t++){
    for(int k=0;k<512;k++){z[k]=features[t][k];z[k+512]=h1[t][k];}
    multiply(&post,z,y);
    for(int k=0;k<512;k++)y[k]=__builtin_fmaxf(0,y[k]);
    multiply(&output,y,mask);
    for(int k=0;k<2*BINS;k++)spectral[t][k]=__builtin_fmaxf(0,mask[k]);
  }
}

static void fft(int backward){
  for(int step=1;step<N;step*=2) {
    int delta=N/(2*step);
    for(int base=0;base<N;base+=step*2) {
      for(int j=base,k=0;j<base+step;j++,k+=delta){
        float r=tx[j+step],i=ty[j+step];
        float tw=backward?s[k]:-s[k];
        float a=r*c[k]-i*tw, b=r*tw+i*c[k];
        tx[j+step]=tx[j]-a;ty[j+step]=ty[j]-b;
        tx[j]+=a;ty[j]+=b;
      }
    }
  }
}
EXPORT void analyze(int frames){
  for(int f=0;f<frames;f++)for(int ch=0;ch<2;ch++){
    for(int i=0;i<N;i++){
      tx[reverse[i]]=window[i]*block[ch][i+f*HOP];
      ty[reverse[i]]=0;
    }
    fft(0);
    for(int k=0;k<BINS;k++) {
      real[f][ch][k]=tx[k];imaginary[f][ch][k]=ty[k];
      spectral[f][ch*BINS+k]=__builtin_sqrtf(tx[k]*tx[k]+ty[k]*ty[k]);
    }
  }
}
// A mixture-consistent soft mask. The accompaniment is computed as the
// exact residual in the player so the two parts reconstruct the input.
EXPORT void synthesize(int frames,float strength){
  for(int ch=0;ch<2;ch++){
    for(int i=0;i<(frames-1)*HOP+N;i++)result[ch][i]=0;
    for(int f=0;f<frames;f++){
      for(int k=0;k<BINS;k++){
        float q=__builtin_fminf(1,spectral[f][ch*BINS+k]);
        float sharpen=q*q/(q*q+(1-q)*(1-q));
        float a=q+strength*(sharpen-q);
        tx[reverse[k]]=real[f][ch][k]*a;
        ty[reverse[k]]=imaginary[f][ch][k]*a;
        if(k>0&&k<N/2){tx[reverse[N-k]]=tx[reverse[k]];ty[reverse[N-k]]=-ty[reverse[k]];}
      }
      fft(1);
      // Sum of squared periodic Hann windows at 75% overlap = 1.5.
      for(int i=0;i<N;i++)result[ch][i+f*HOP]+=tx[i]*window[i]*(1.f/(N*1.5f));
    }
  }
}
