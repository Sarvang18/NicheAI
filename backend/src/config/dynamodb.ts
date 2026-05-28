import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand, GetCommand, QueryCommand, UpdateCommand, DeleteCommand } from "@aws-sdk/lib-dynamodb";

const isConfigured = Boolean(
  process.env.AWS_ACCESS_KEY_ID &&
  process.env.AWS_SECRET_ACCESS_KEY &&
  process.env.AWS_REGION
);

let docClient: DynamoDBDocumentClient | null = null;

if (isConfigured) {
  const client = new DynamoDBClient({
    region: process.env.AWS_REGION!,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
  });

  docClient = DynamoDBDocumentClient.from(client, {
    marshallOptions: { removeUndefinedValues: true },
  });

  console.log("DynamoDB client initialized for region:", process.env.AWS_REGION);
} else {
  console.warn("DynamoDB not configured — will fall back to PostgreSQL for messages.");
}

export function isDynamoConfigured(): boolean {
  return isConfigured && docClient !== null;
}

export async function putItem(tableName: string, item: Record<string, any>): Promise<void> {
  if (!docClient) return;
  await docClient.send(new PutCommand({ TableName: tableName, Item: item }));
}

export async function getItem(tableName: string, key: Record<string, any>): Promise<Record<string, any> | null> {
  if (!docClient) return null;
  const result = await docClient.send(new GetCommand({ TableName: tableName, Key: key }));
  return result.Item || null;
}

export async function queryItems(
  tableName: string,
  keyCondition: string,
  expressionValues: Record<string, any>,
  options?: {
    indexName?: string;
    limit?: number;
    scanIndexForward?: boolean;
    expressionNames?: Record<string, string>;
  }
): Promise<Record<string, any>[]> {
  if (!docClient) return [];
  const result = await docClient.send(
    new QueryCommand({
      TableName: tableName,
      KeyConditionExpression: keyCondition,
      ExpressionAttributeValues: expressionValues,
      ExpressionAttributeNames: options?.expressionNames,
      IndexName: options?.indexName,
      Limit: options?.limit,
      ScanIndexForward: options?.scanIndexForward ?? true,
    })
  );
  return result.Items || [];
}

export async function updateItem(
  tableName: string,
  key: Record<string, any>,
  updateExpression: string,
  expressionValues: Record<string, any>
): Promise<void> {
  if (!docClient) return;
  await docClient.send(
    new UpdateCommand({
      TableName: tableName,
      Key: key,
      UpdateExpression: updateExpression,
      ExpressionAttributeValues: expressionValues,
    })
  );
}

export async function deleteItem(tableName: string, key: Record<string, any>): Promise<void> {
  if (!docClient) return;
  await docClient.send(new DeleteCommand({ TableName: tableName, Key: key }));
}

/**
 * Get a Unix epoch timestamp N days in the future for DynamoDB TTL.
 */
export function getTTL(days: number): number {
  return Math.floor(Date.now() / 1000) + days * 86400;
}

export default {
  isDynamoConfigured,
  putItem,
  getItem,
  queryItems,
  updateItem,
  deleteItem,
  getTTL,
};
