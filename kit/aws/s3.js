import { AWS_S3_DEFAULT_BUCKET_NAME } from 'astro:env/server';

import { basename, dirname, extname } from 'node:path';

import { S3Client, ListObjectsV2Command, HeadObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export const client = new S3Client();

export async function headObject(Bucket = AWS_S3_DEFAULT_BUCKET_NAME, Key, { includePreviewUrl, includeDownloadUrl, includeDeleteUrl } = {}) {
  const request = formatRequest({ Bucket, Key });
  try {
    const response = await client.send(new HeadObjectCommand(request));
    return {
      request,
      success: true,
      item: {
        key: Key,
        ext: extname(Key),
        path: dirname(Key),
        name: basename(Key),
        size: response.ContentLength,
        type: response.ContentType,
        uuid: response.Metadata?.uuid,
        originalName: response.Metadata?.['original-filename'],
        lastModified: response.LastModified,
        previewUrl: includePreviewUrl && getSignedPreviewUrl(Bucket, Key),
        downloadUrl: includeDownloadUrl && getSignedDownloadUrl(Bucket, Key),
        deleteUrl: includeDeleteUrl && getSignedDeleteUrl(Bucket, Key),
      },
    };
  }
  catch (error) {
    return { request, error };
  }
}

export async function listObjects(Bucket = AWS_S3_DEFAULT_BUCKET_NAME, { prefix, limit, startkey, token, includePreviewUrl, includeDownloadUrl, includeDeleteUrl } = {}) {
  const request = formatRequest({
    Bucket,
    Prefix: prefix,
    MaxKeys: limit,
    ContinuationToken: token,
    StartAfter: startkey,
  });

  try {
    const response = await client.send(new ListObjectsV2Command(request));
    const items = (response.Contents || []).map((item) => {
      return {
        key: item.Key,
        ext: extname(item.Key),
        path: dirname(item.Key),
        name: basename(item.Key),
        size: item.Size,
        class: item.StorageClass,
        previewUrl: includePreviewUrl && getSignedPreviewUrl(Bucket, item.Key),
        downloadUrl: includeDownloadUrl && getSignedDownloadUrl(Bucket, item.Key),
        deleteUrl: includeDeleteUrl && getSignedDeleteUrl(Bucket, item.Key),
      };
    });
    return {
      request,
      success: true,
      truncated: response.IsTruncated,
      token: response.NextContinuationToken,
      count: response.KeyCount,
      items,
    };
  }
  catch (error) {
    return { request, error };
  }
}

export function getSignedPreviewUrl(Bucket = AWS_S3_DEFAULT_BUCKET_NAME, Key, { expiresIn = 3600 } = {}) {
  return getSignedUrl(client, new GetObjectCommand({ Bucket, Key }), { expiresIn });
}

export function getSignedDownloadUrl(Bucket = AWS_S3_DEFAULT_BUCKET_NAME, Key, { expiresIn = 3600 } = {}) {
  return getSignedUrl(client, new GetObjectCommand({ Bucket, Key, ResponseContentDisposition: `attachment; filename="${basename(Key)}"` }), { expiresIn });
}

export function getSignedDeleteUrl(Bucket = AWS_S3_DEFAULT_BUCKET_NAME, Key, { expiresIn = 3600 } = {}) {
  return getSignedUrl(client, new DeleteObjectCommand({ Bucket, Key }), { expiresIn });
}

function formatRequest(input) {
  // Remove all `undefined` values from the request object.
  return Object.entries(input).reduce((memo, [key, val]) => {
    if (typeof val !== 'undefined') memo[key] = val;
    return memo;
  }, {});
}
