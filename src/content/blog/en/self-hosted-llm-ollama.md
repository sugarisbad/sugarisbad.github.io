---
title: 'Self-hosted LLMs in production: Ollama, quantization and hardware limits'
titleHtml: 'Self-hosted LLMs in production: Ollama, quantization and <em>hardware limits</em>'
description: 'Which model fits your server, what it costs, and when an API is actually cheaper. We do the memory math, pick a quant and serve the model over HTTP.'
pubDate: 2026-06-15
updatedDate: 2026-12-11
cat: ai
tags: [self-hosted ai, ollama]
minutes: 7
ctaTitle: 'Want to run <em>Ollama on your own server</em>?'
ctaText: 'We’ll deploy the model on your hardware and set up an HTTP API. Your application can send requests over your own network without paying an external provider per token.'
---

## How much memory you actually need

Allow memory for weights, active context and the runtime. Use the approximate sizes below to shortlist candidates. The model file size is not the peak memory used during generation.

```text
8 GB VRAM/RAM   → 7–8B  (llama3.1:8b, qwen2.5:7b)
16 GB           → 14B   (qwen2.5:14b)
24 GB           → 27–32B (gemma2:27b, qwen2.5:32b)
```

Models also run on a CPU. Core count alone does not predict speed. Measure time to first token and generation throughput on a representative request, holding the model, quantization, context length and concurrency constant.

## Quantization: where the free lunch ends

Quantisation reduces the size of the weights and changes numerical precision. Compare Q4 and Q8 on the same workload. If two model sizes fit, test both: parameter count alone does not predict answer quality.

```bash
$ ollama pull qwen2.5:14b        # Q4_K_M by default
$ ollama run qwen2.5:14b "Summarize: …"
# the HTTP API is already listening:
$ curl localhost:11434/api/generate \
    -d '{"model":"qwen2.5:14b","prompt":"…"}'
```

<div class="practice"><span>FROM PRACTICE</span>By default Ollama unloads the model after 5 idle minutes — the first request after a pause "lags". For production we set <code>OLLAMA_KEEP_ALIVE=-1</code> and cap context memory via <code>num_ctx</code>.</div>

## To production: systemd, limits, access

Run Ollama as a systemd service or in a container. Bind the API to 127.0.0.1 and route external requests through a reverse proxy that checks a token. Limit concurrency: two demanding requests sharing one GPU can slow each other down.

```text
OLLAMA_HOST=127.0.0.1:11434
OLLAMA_KEEP_ALIVE=-1
OLLAMA_NUM_PARALLEL=1
OLLAMA_MAX_LOADED_MODELS=1
```

## Compare models on one workload

Build a small anonymised workload: a short enquiry, a long conversation and a question the supplied information cannot answer. Write down the expected action for each before comparing outputs. Otherwise a more confident answer can look better even when it is wrong.

Run the same prompts on two candidate quantisations. Measure both a cold request and a request sharing a busy GPU. Record quality on the examples, time to first token and peak memory. Compare renting a GPU, running your own machine and paying for an external API against those measurements.

## When an API is cheaper after all

Multiply monthly input and output tokens by their respective API prices. For example, with 20 million input tokens and 5 million output tokens, a provider charging per million would bill **20 × input rate + 5 × output rate**. Compare that with monthly GPU rental and operating costs at the same load. A requirement to keep data in your environment is a separate constraint, regardless of price.

<div class="checklist">
  <div>Model picked by memory: the biggest that fits in Q4</div>
  <div>OLLAMA_KEEP_ALIVE=-1 — the model stays loaded between requests</div>
  <div>API listens on 127.0.0.1; outside access via authed proxy</div>
  <div>Concurrency capped to GPU capacity</div>
  <div>Break-even point against a cloud API calculated</div>
</div>
