// The language model works here, in its own thread, so the page never freezes.
import { WebWorkerMLCEngineHandler } from 'https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/+esm';
const handler = new WebWorkerMLCEngineHandler();
self.onmessage = (e) => handler.onmessage(e);
