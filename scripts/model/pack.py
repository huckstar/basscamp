"""Pack Open-Unmix UMX-HQ's MIT-licensed bass net for Basscamp's browser worker.
Requires numpy and onnx. The runtime does not use Python or require a download.
"""
import argparse
import hashlib
from pathlib import Path
from io import BytesIO
import numpy as np
from onnx import load, numpy_helper

parser = argparse.ArgumentParser()
parser.add_argument("source", type=Path)
parser.add_argument("--out", type=Path, default=Path("public/models/umx-bass.bin"))
args = parser.parse_args()
if hashlib.sha256(args.source.read_bytes()).hexdigest() != '8931033f04666fdcf300d610579351d74275a6c55dd4346009290c844033726f':
    raise ValueError("Expected the MixDirective ONNX export of the UMX-HQ bass network (see README).")
w = {i.name:numpy_helper.to_array(i) for i in load(str(args.source)).graph.initializer}
out = BytesIO()

def floats(a):
    out.write(np.asarray(a, dtype='<f4').tobytes())

# Pack 32 output rows together. We dequantize each tile once when loading a
# song, allowing efficient SIMD matrix/vector products at every time frame.
def matrix(weight, bias):
    width = weight.shape[1]
    height = (len(bias)+31)//32*32
    pad = height - weight.shape[0]
    weight = np.pad(weight, ((0, pad), (0, 0)))
    scales = np.maximum(np.max(np.abs(weight), axis=1)/127, 1.e-12)
    quants = np.rint(weight/scales[:, None]).clip(-127,127).astype('i1')
    floats(np.pad(bias, (0,pad)))
    floats(scales)
    out.write(quants.reshape(-1,32,width).transpose(0,2,1).tobytes())

def dense(name,layer):
    # Fold affine batch normalization and the final band gains into the
    # preceding matrix. Nonlinearities remain in the kernel.
    wb = w['onnx::MatMul_'+str(name)].T
    key = 'm.bn'+str(layer)+'.'
    scale = w[key+'weight'] / np.sqrt(w[key+'running_var']+1.e-5)
    bias = w[key+'bias'] - w[key+'running_mean'] * scale
    if layer == 3:
        amp = np.tile(w['m.output_scale'],2)
        scale *= amp
        bias = bias*amp + np.tile(w['m.output_mean'],2)
    matrix(wb*scale[:,None], bias)

out.write(b'UMX1')
floats(w['m.input_mean'])
floats(w['m.input_scale'])
dense(511,1)
for index in [554,597,640]:
    bias,inp,state = [w['onnx::LSTM_'+str(i)] for i in range(index,index+3)]
    for d in (0,1):
        matrix(np.concatenate([inp[d],state[d]], axis=1), bias[d,:1024]+bias[d,1024:])
dense(643,2)
dense(644,3)
args.out.write_bytes(out.getvalue())
print(len(out.getvalue()),'bytes')
