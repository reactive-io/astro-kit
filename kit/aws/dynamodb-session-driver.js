import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { AWS_DYNAMODB_SESSION_TABLE_NAME } from 'astro:env/server';

const docClient = DynamoDBDocumentClient.from(new DynamoDBClient());
const DEFAULT_TTL = 60 * 60 * 24;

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
      await docClient.send(new PutCommand({
        TableName: AWS_DYNAMODB_SESSION_TABLE_NAME,
        Item: { id: key, data: value, expiresAt },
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
