import { describe, expect, it } from 'vitest';

import { S3FileStorage } from '../../../src/shared/adapters/s3-file-storage.js';

// Signing is pure math, no storage needed. The rest of the adapter is tested
// against a real one in tests/integration/storage.
describe('S3FileStorage presigned URLs', () => {
  it('point to the public endpoint, not to the one the API uses', async () => {
    const files = new S3FileStorage({
      endpoint: 'http://rustfs:9000',
      publicEndpoint: 'http://localhost:9000',
      region: 'us-east-1',
      bucket: 'cardumy',
      accessKeyId: 'key',
      secretAccessKey: 'secret',
    });

    const upload = await files.createUploadUrl(
      'a.png',
      { contentType: 'image/png', sizeBytes: 10 },
      60,
    );
    const download = await files.createDownloadUrl('a.png', 60);
    files.close();

    expect(new URL(upload.url).origin).toBe('http://localhost:9000');
    expect(new URL(download).origin).toBe('http://localhost:9000');
  });
});
