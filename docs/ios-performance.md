# Bloomroom CPU measurements

Compared the iOS branch before the native generator changes (a026ace) with 3c8096e. Both versions ran in the same Linux workspace with Swift 6.1.2, release optimization and whole-module optimization. The [benchmark](../ios/Benchmarks/Studio.swift) uses the real placement actor and the same flower sequence. See the [run instructions](../ios/README.md#reproducing-the-cpu-benchmark).

| Operation | Previous median | New median |
| --- | ---: | ---: |
| Prepare starter meshes from a mapped archive | 30.86 ms | 1.74 ms |
| Find space for a 60th daisy | 6.773 ms | 0.157 ms |
| Solve a drag position among 59 stems | 0.261 ms | 0.511 ms |

Three alternating runs per version, excluding the first trial in each process. Mesh preparation uses six timed trials per run. Each of the five retained placement trials averages 40 suggestions and 400 drag positions separately. The table shows medians across the retained trials. These are warm CPU timings. They include actor calls for placement, and exclude app startup, disk mapping, UI, GPU work and display latency.

The new loader reconstructs the starter grids on demand. A byte comparison of all 98 base templates with the previous Garden.bin matched every vertex and index. New flowers vary by seed. The suggestion path validates the existing bouquet once per search. The drag solver does more work per frame to calculate stalk and individual leaf contacts. It still uses approximate collision shapes. Stems in their original starter positions retain authored spacing.

On physical iPhones, measure frame times and touch latency during dragging, rotation and recovery with 37 and 60 stems. Also check memory and thermal behavior. These CPU results do not establish an overall frame rate improvement.
