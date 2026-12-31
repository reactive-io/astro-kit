import { GetCommand, UpdateCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { AWS_DYNAMODB_SESSION_TABLE_NAME } from 'astro:env/server';

import { docClient } from './dynamodb';

const DEFAULT_TTL = 60 * 60 * 12; // 12 hours

export default function dynamodbSessionDriver({ ttl = DEFAULT_TTL } = {}) {
  return {
    async getItem(key) {
      const { Item } = await docClient.send(new GetCommand({
        TableName: AWS_DYNAMODB_SESSION_TABLE_NAME,
        Key: { id: key },
        ConsistentRead: true,
      }));

      if (!Item) return null;
      if (Item.expiresAt && Item.expiresAt <= Math.floor(Date.now() / 1000)) return null;

      return Item.data ?? null;
    },
    async setItem(key, value) {
      const expiresAt = Math.floor(Date.now() / 1000) + ttl;
      await docClient.send(new UpdateCommand({
        TableName: AWS_DYNAMODB_SESSION_TABLE_NAME,
        Key: { id: key },
        UpdateExpression: 'SET #data = :data, expiresAt = if_not_exists(expiresAt, :expiresAt)',
        ExpressionAttributeNames: { '#data': 'data' },
        ExpressionAttributeValues: { ':data': value, ':expiresAt': expiresAt },
      }));
    },
    async removeItem(key) {
      await docClient.send(new DeleteCommand({
        TableName: AWS_DYNAMODB_SESSION_TABLE_NAME,
        Key: { id: key },
      }));
    },
  };
}
