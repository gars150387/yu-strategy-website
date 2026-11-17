export class RateLimiter {
  constructor({ limit = 10, windowMs = 5 * 60 * 1000, now = () => Date.now() } = {}) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.now = now;
    this.buckets = new Map();
  }

  check(key) {
    const timestamp = this.now();
    const bucket = (this.buckets.get(key) ?? []).filter((value) => timestamp - value < this.windowMs);
    if (bucket.length >= this.limit) throw new Error('Too many attempts. Please try again later.');
    bucket.push(timestamp);
    this.buckets.set(key, bucket);
  }
}
