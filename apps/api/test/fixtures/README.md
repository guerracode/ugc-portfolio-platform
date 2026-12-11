# Synthetic QA media

Generated locally by `tools/generate-qa-media.mjs` from FFmpeg's testsrc/color and sine sources. No creator data or third-party footage. The MP4 is two seconds of H.264/yuv420p + AAC with faststart. JPG/PNG/WebP are synthetic purple images. All were decoded with FFmpeg CLI before copying here.

The near-limit integration test appends a valid ISO BMFF `free` box to this small MP4 to reach 99,500,000 bytes without storing a 100 MB fixture in Git. This tests transport, ranges, checksums and quota, not sustained high-bitrate video playback. Generator and hashes are recorded in the QA report.

FFmpeg is used only as a local QA tool; its executable is not included here or in the production dependencies.
