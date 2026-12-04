/**
 * Thin S3 adapter so the handler logic can be tested with an in-memory fake.
 * The AWS SDK v3 is provided by the nodejs22.x Lambda runtime, so it is imported lazily.
 */
export async function createS3Storage() {
  const { S3Client, PutObjectCommand, GetObjectCommand } = await import('@aws-sdk/client-s3');
  const client = new S3Client({});
  return {
    async put({ bucket, key, body, contentType, cacheControl }) {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: body,
          ContentType: contentType,
          CacheControl: cacheControl,
        }),
      );
    },
    /** Returns the object body, or null when the key does not exist. */
    async getText({ bucket, key }) {
      try {
        const res = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
        return await res.Body.transformToString();
      } catch (err) {
        if (err?.name === 'NoSuchKey' || err?.$metadata?.httpStatusCode === 404) return null;
        throw err;
      }
    },
  };
}
