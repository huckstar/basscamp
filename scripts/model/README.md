# Browser bass estimator

A normal build needs neither Python nor a model download. The runtime ships in `public/models/kernel.wasm` and the packed weights in `public/models/umx-bass.bin`. The independent HTML file embeds both. They are loaded only for single-mix separation. A current browser with WebAssembly SIMD and Web Workers is required for the model.

## Origin

The bass network is the UMX-HQ target from [Open-Unmix](https://github.com/sigsep/open-unmix-pytorch) by Inria, distributed under the [MIT license](../../public/models/LICENSE.txt). The source checkpoint is [bass-8d85a5bd.pth](https://doi.org/10.5281/zenodo.3370489). This project uses the [MixDirective ONNX export](https://huggingface.co/MixDirective/open-unmix-umxhq-bass-onnx) and checks its published SHA-256 fingerprint before conversion.

F.-R. Stöter, S. Uhlich, A. Liutkus and Y. Mitsufuji (2019). [Open-Unmix – A Reference Implementation for Music Source Separation](https://doi.org/10.21105/joss.01667). Journal of Open Source Software, 4(41), 1667.

## Optional rebuild

Run these commands from the project root with Python, NumPy, ONNX and Zig 0.14.1 available. The input ONNX export is approximately 36 MB.

```sh
curl -fL https://huggingface.co/MixDirective/open-unmix-umxhq-bass-onnx/resolve/main/model.onnx -o /tmp/umxhq-bass.onnx
python3 scripts/model/pack.py /tmp/umxhq-bass.onnx
sh scripts/model/compile.sh
npm test
npm run build
```

Set the environment variable `ZIG` to use a Zig binary outside PATH. The model packer folds affine normalization, quantizes each output row with its own scale and interleaves groups of 32 rows. On startup the kernel expands the weights once for SIMD computation.

## Signal path

The worker reads 44.1 kHz PCM in overlapping blocks of 396 hops. It reflects edges and adds 52 hops of context on each side. A stereo 4096-point Hann STFT with 1024-sample hop supplies magnitudes. Three bidirectional LSTM layers, projections and an output mask estimate the bass. The kernel softens the transition between a magnitude mask and a sharpened mask. Synthesis uses the mix phase, squared-window normalization and a crossfade between blocks.

During playback the backing is the sample-wise residual. The full mix sums the two paths, up to floating-point rounding, changing gain, time stretching and short boundary ramps. Several instruments can occupy the same bins. The isolated bass can contain kick or keyboard, and some bass can remain in the backing. For an exact mute, supply synchronized bass and backing stems.

`test/audio.test.ts` runs real inference on a repeatable generated mixture and checks projection onto the known bass and backing signals. It also checks timing, pitch preservation and stereo range boundaries. These measurements describe the test signals only.
