import { AWS_REGION, AWS_PROFILE } from 'astro:env/server';

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

export const ddbClient = new DynamoDBClient({
  region: AWS_REGION,
  ...(AWS_PROFILE ? { profile: AWS_PROFILE } : {}),
});
export const docClient = DynamoDBDocumentClient.from(ddbClient, {
  marshallOptions: {
    removeUndefinedValues: true,
  },
});
