/**
 * MIT No Attribution License
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this
 * software and associated documentation files (the "Software"), to deal in the Software
 * without restriction, including without limitation the rights to use, copy, modify,
 * merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
 * permit persons to whom the Software is furnished to do so.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED,
 * INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A
 * PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
 * HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
 * OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
 * SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */

import { DynamoDBClient, DescribeTableCommand } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  ExecuteStatementCommand,
  ExecuteTransactionCommand,
  GetCommand,
  BatchGetCommand,
  QueryCommand,
  ScanCommand,
  PutCommand,
  BatchWriteCommand,
  DeleteCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';

import {
  marshall as marshallItem,
  unmarshall as unmarshallItem,
} from '@aws-sdk/util-dynamodb';

/**
 * @module dynamodb
 * @author OpenSource
 *
 * A single-file JavaScript module that makes it easier to use Amazon DynamoDB.
 *
 * NOTE: This module requires the `@aws-sdk/client-dynamodb` and `@aws-sdk/lib-dynamodb` packages from the AWS SDK.
 *
 * Provides functions that perform the most common DynamoDB operations with a more consistent interface and standardized responses. Both the `DynamoDBClient` as {@link ddbClient} and the `DynamoDBDocumentClient` as {@link docClient} are exported for more advanced use cases.
 *
 * To use as a single-file, include the `./src/dynamodb.js` into your desired location.
 *
 * You can then import each function individually via `import { getItem, queryIndex } from './path/to/dynamodb';` or import the entire module via `import * as dynamodb from './path/to/dynamodb';` and access the functions as properties via `dynamodb.getItem` or `dynamodb.queryIndex`.
 */

const marshallOptions = {
  allowImpreciseNumbers: false, // [Always default] Raise an error if numbers would lose precision.
  convertClassInstanceToMap: false, // [Always default] Can have unexpected results on what data is marshalled so best to not allow this.
  convertEmptyValues: false, // [Always default] Empty strings and binaries should be sanatized along with empty objects, arrays, and NaN.
  convertTopLevelContainer: true, // [DocumentClient default] NOTE: DocumentClient will only convert nested attributes. Must change this for independent items.
  removeUndefinedValues: true, // Removes undefined attributes before they raise a marshall error.
};

const unmarshallOptions = {
  convertWithoutMapWrapper: true, // [DocumentClient default] NOTE: DocumentClient uses this for top-level attributes. Must change this for independent items.
  wrapNumbers: false, // [Always default] Convert DynamoDB numbers into JavaScript numbers.
};

/**
 * @const
 * @type {DynamoDBClient}
 *
 * The {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/dynamodb/ | DynamoDBClient} is the low-level client used to interact directly with Amazon DynamoDB. Set options using {@link https://docs.aws.amazon.com/sdkref/latest/guide/environment-variables.html | envrionmental variables}.
 */
export const ddbClient = new DynamoDBClient();

/**
 * @const
 * @type {DynamoDBDocumentClient}
 *
 * The {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/Package/-aws-sdk-lib-dynamodb/ | DynamoDBDocumentClient} is the high-level client used to interact with Amazon DynamoDB. This client automatically marshalls JSON into a DynamoDB record before save or unmarshalls a DynamoDB record into JSON after read.
 */
export const docClient = new DynamoDBDocumentClient(ddbClient, { marshallOptions, unmarshallOptions });

/**
 * Uses the `marshall` function from {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/Package/-aws-sdk-util-dynamodb/ | @aws-sdk/util-dynamodb}
 * and {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/Package/-aws-sdk-util-dynamodb/Interface/marshallOptions | marshallOptions}
 * configured the same way as the DynamoDBDocumentClient for consistency.
 *
 * Configured options are: `allowImpreciseNumbers: false`, `convertClassInstanceToMap: false`, `convertEmptyValues: false`, `convertTopLevelContainer: false`, and `removeUndefinedValues: true`.
 *
 * @param {Object} item - Item to marshall
 * @returns {Object} Item marshalled into a DynamoDB Record.
 */
export function marshall(item) {
  // NOTE: Need to disable `convertTopLevelContainer` as independent items would unnecessarily be wrapped in a map object.
  return marshallItem(item, { ...marshallOptions, convertTopLevelContainer: false });
}

/**
 * Uses the `unmarshall` function from {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/Package/-aws-sdk-util-dynamodb/ | @aws-sdk/util-dynamodb}
 * and {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/Package/-aws-sdk-util-dynamodb/Interface/unmarshallOptions | marshallOptions}
 * configured the same way as the DynamoDBDocumentClient for consistency.
 *
 * Configured options are: `convertWithoutMapWrapper: false`, and `wrapNumbers: false`.
 *
 * @param {Object} item - Item to unmarshall
 * @returns {Object} Item unmarshalled into a JavaScript Object.
 */
export function unmarshall(item) {
  // NOTE: Need to disable `convertWithoutMapWrapper` as independent items have wrapped attributes.
  return unmarshallItem(item, { ...unmarshallOptions, convertWithoutMapWrapper: false });
}

/**
 * Uses {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/dynamodb/command/ExecuteStatementCommand/ | ExecuteStatementCommand}
 * and makes a PartiQL request to DynamoDB that allows for reads and singleton writes. If attempted to write more than one item at a time DynamoDB will return an error.
 *
 * Params must match the parameter slots in your statement exactly so `select * from "table" where pk = ? and sk = ?` would need a two element params list such as `[123, 456]`.
 *
 * If more than 1MB of data or the requested limit is evaluated you will receive a `lasttoken` in the response. You can then send that as `nexttoken` to retreive additional items.
 *
 * @async
 * @param {string} statement - PartiQL statement.
 * @param {Object} [options={}] - Options
 * @param {any[]} [options.params] - Parameters that match the ?s in your statement
 * @param {string} [options.nexttoken] - Token to restart a previous statement
 * @param {number} [options.limit] - Maximum number of items to evaluate
 * @param {boolean} [options.consistent] - Use a strongly consistent read
 *
 * @returns {Object} Result `Object`
 * @property {boolean} result.success - The operation was successful
 * @property {Object[]} result.items - Items retrieved from the table or `[]` if no items was found
 * @property {number} result.count - Number of items retrieved
 * @property {string} result.lasttoken - Token to restart this statement
 * @property {Object} result.error - Error object if the operation was unsuccessful
 */
export async function executeStatement(statement, { params, nexttoken, limit, consistent } = {}) {
  const request = formatRequest({
    Statement: statement,
    Parameters: params,
    NextToken: nexttoken,
    Limit: limit,
    ConsistentRead: consistent,
  });

  try {
    const response = await docClient.send(new ExecuteStatementCommand(request));
    return {
      request,
      success: true,
      items: response.Items,
      count: response.Items?.length,
      lasttoken: response.NextToken,
    };
  }
  catch (error) {
    return { error };
  }
}

/**
 * Uses {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/dynamodb/command/ExecuteTransactionCommand/ | ExecuteTransactionCommand}
 * and makes multiple PartiQL request to DynamoDB that allows for singleton reads and singleton writes. If attempted to read or write more than one item at a time DynamoDB will return an error.
 * If any statement in the transaction fails, the entire tranaction will fail and the `error` will include a reason in `CancellationReasons`.
 *
 * Transaction Statements have additional constraints: 1. You cannot mix read and write operations. 2. Write operations cannot return attributes. 3. An item can only be operated on once. 4. Consistent Read is not supported.
 *
 * Params must match the parameter slots in your statement exactly so `select * from "table" where pk = ? and sk = ?` would need a two element params list such as `[123, 456]`.
 *
 * This function takes an Array of Statement Arrays that are similar in format used by {@link executeStatement}: `['select * from "table" where pk: ? and sk: ?', { params: { pk: 1, sk: 2}}]`.
 *
 * If more than 1MB of data or the requested limit is evaluated you will receive a `lasttoken` in the response. You can then send that as `nexttoken` to retreive additional items.
 *
 * @async
 * @param {Array[]} statements - Array of Statement Arrays.
 * @param {Object} [options] - Options
 * @param {string} [options.nexttoken] - Token to restart a the previous statement
 *
 * @returns {Object} Result `Object`
 * @property {boolean} result.success - The operation was successful
 * @property {Object[]} result.items - Items retrieved from the table or `[]` if no items was found
 * @property {number} result.count - Number of items retrieved
 * @property {string} result.lasttoken - Token to restart a this statement
 * @property {Object} result.error - Error object if the operation was unsuccessful
 */
export async function executeTransaction(statements, { nexttoken } = {}) {
  const request = formatRequest({
    TransactStatements: statements.map(([statement, { params } = {}]) => {
      return formatRequest({
        Statement: statement,
        Parameters: params,
      });
    }),
    ClientRequestToken: nexttoken,
  });

  try {
    const response = await docClient.send(new ExecuteTransactionCommand(request));
    return {
      request,
      success: true,
      items: response.Responses?.map(resp => resp?.Item),
      count: response.Responses?.length,
      lasttoken: response.NextToken,
    };
  }
  catch (error) {
    return { error };
  }
}

/**
 * Uses {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/dynamodb/command/GetItemCommand/ | GetItemCommand}
 * and retrieves 1 item only when given a key. If `attributes` are not provided the entire item is returned.
 *
 * @async
 * @param {string} tableName - Table name
 * @param {Object} key - Primary key: `{ partition: 'abc', sort: 123 }`
 * @param {Object} [options={}] - Optional parameters
 * @param {string[]} [options.attributes] - Attributes to retrieve: `['name', 'email', 'phone']`
 * @param {boolean} [options.consistent] - Use a strongly consistent read
 *
 * @returns {Object} Result `Object`
 * @property {boolean} result.success - The operation was successful
 * @property {Object} result.item - Item retrieved from the table or `undefined` if no item was found
 * @property {Object} result.error - Error object if the operation was unsuccessful
 */
export async function getItem(tableName, key, { attributes, consistent } = {}) {
  const request = formatRequest({
    TableName: tableName,
    Key: key,
    AttributesToGet: attributes,
    ConsistentRead: consistent,
  });

  try {
    const response = await docClient.send(new GetCommand(request));
    return {
      request,
      success: true,
      item: response.Item,
    };
  }
  catch (error) {
    return { request, error };
  }
}

/**
 *
 * Uses {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/dynamodb/command/BatchGetItemCommand/ | BatchGetItemCommand}
 * and retrieves up to 100 items when given an array of keys. If `attributes` are not provided the entire item is returned.
 *
 * If more than 100 items are requested a `ValidationException` error is raised, so this function slices off the first 100 and ignores the rest.
 * If more than 16mb of data is read DynamoDB will return the additional ids as `unprocessed`. You can then retry another request with these ids.
 *
 * @async
 * @param {string} tableName - Table name
 * @param {Object[]} keys - Primary keys: `[{ partition: 'abc', sort: 123 }, { partition: 'def', sort: 456 }].`
 * @param {Object} [options={}] - Optional parameters
 * @param {string[]} [options.attributes] - Attributes to retrieve: `['name', 'email', 'phone']`
 * @param {boolean} [options.consistent] - Use a strongly consistent read
 *
 * @returns {Object} Result `Object`
 * @property {boolean} result.success - The operation was successful
 * @property {Object[]} result.items - Items retrieved from the table or `[]` if no items was found
 * @property {number} result.count - Number of items retrieved
 * @property {Object} result.unprocessed - Unprocessed keys that were not retrieved
 * @property {Object} result.error - Error object if the operation was unsuccessful
 */
export async function batchGetItem(tableName, keys, { attributes, consistent } = {}) {
  const request = formatRequest({
    RequestItems: {
      [tableName]: {
        // NOTE: BatchGetItem can only take a maximum of 100 keys
        Keys: keys.slice(0, 100),
        AttributesToGet: attributes,
        ConsistentRead: consistent,
      },
    },
  });

  try {
    const response = await docClient.send(new BatchGetCommand(request));
    return {
      request,
      success: true,
      items: response.Responses[tableName],
      count: response.Responses[tableName]?.length,
      unprocessed: response.UnprocessedKeys[tableName],
    };
  }
  catch (error) {
    return { request, error };
  }
}

/**
 * Uses {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/dynamodb/command/QueryCommand/ | QueryCommand}
 * and queries an index with conditions and returns indexed items with a count. If `attributes` are not provided the entire index item is returned.
 *
 * The `condition` is required must include a partition key, but the sort key is optional. The partition key must be `eq` and the sort key can be: `eq`, `gt`, `ge`, `lt`, `le`, `begins_with`, or `between`.
 *
 * The `filter` cannot include either the partition key or the sort key and can be: `eq`, `ne`, `gt`, `ge`, `lt`, `le`, `begins_with`, `between`, `in`, `contains`, `not_contains`, `null`, or `undefined`.
 *
 * You can use complex conditions such as `{ id: { eq: 123 }, name: { begins_with: 'a' } }` or `{ address: { null: true}, age: { undefined: false } }`
 *
 * You can also use simple conditions such as `{ id: 123 }` -> `{ id: { eq: 123 } }` or  `{ id: [1, 2, 3] }` -> `({ id: { in: [1, 2, 3] } })` and `{ id: undefined }` -> `{ id: { undefined: true } }`
 *
 * Once 1mb of data is read then the last evaluated item will have its key returned in `lastkey`. You can then use it as the `nextkey` in a subsequent queries to get more items.
 *
 * @async
 * @param {string} tableName - Table name
 * @param {string} indexName - Index name
 * @param {Object} condition - Index key condition: `{ partition: { eq: 'abc'}, sort: { gt: 123 } }`
 * @param {Object} [options={}] - Optional parameters
 * @param {boolean} [options.count] - Only return the count without returning items
 * @param {string[]} [options.attributes] - Attributes to retrieve: `['name', 'email', 'phone']`
 * @param {Object} [options.filter] - Filter condition: `{ start_date: { gt: '2020-01-01'}, team_id: { in: [1, 2, 3] } }`
 * @param {boolean} [options.condor] - Process filter condition using `OR` instead of the default `AND`
 * @param {Object} [options.nextkey] - Primary key of the first item this retrieval will evaluate
 * @param {boolean} [options.descending] - Traverse the sort key in descending order
 * @param {number} [options.limit] - Maximum number of items to evaluate before the filter condition
 * @param {boolean} [options.consistent] - Use a strongly consistent read. Not supported on Global Secondary Indexes.
 *
 * @returns {Object} Result `Object`
 * @property {boolean} result.success - The operation was successful
 * @property {Object[]} result.items - Items retrieved from the table or `[]` if no items was found
 * @property {number} result.count - Number of items retrieved
 * @property {number} result.scanned - Number of items evaluated
 * @property {Object} result.lastkey - Primary key of the last item evaluated
 * @property {Object} result.error - Error object if the operation was unsuccessful
 */
export async function queryIndex(tableName, indexName, condition, { count, attributes, filter, condor, nextkey, descending, limit, consistent } = {}) {
  return await performRead(QueryCommand, tableName, { indexName, condition, count, attributes, filter, condor, nextkey, descending, limit, consistent });
}

/**
 * Uses {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/dynamodb/command/ScanCommand/ | ScanCommand}
 * and scans an index without a condition and returns indexed items with a count. If `attributes` are not provided the entire index item is returned. If you want to use a condition you must use the {@link queryIndex} function instead.
 *
 * The `scanIndex` function is useful when you want to scan a subset of table data that has been projected into a {@link https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/GSI.html | Global Secondary Index}.
 *
 * The `filter` cannot include either the partition key or the sort key and can be: `eq`, `ne`, `gt`, `ge`, `lt`, `le`, `begins_with`, `between`, `in`, `contains`, `not_contains`, `null`, or `undefined`.
 *
 * You can use complex conditions such as `{ id: { eq: 123 }, name: { begins_with: 'a' } }` or `{ address: { null: true}, age: { undefined: false } }`
 *
 * You can also use simple conditions such as `{ id: 123 }` -> `{ id: { eq: 123 } }` or  `{ id: [1, 2, 3] }` -> `({ id: { in: [1, 2, 3] } })` and `{ id: undefined }` -> `{ id: { undefined: true } }`
 *
 * Once 1mb of data is read then the last evaluated item will have its key returned in `lastkey`. You can then use it as the `nextkey` in a subsequent queries to get more items.
 *
 * @async
 * @param {string} tableName - Table name
 * @param {string} indexName - Index name
 * @param {Object} [options={}] - Optional parameters
 * @param {boolean} [options.count] - Only return the count without returning items
 * @param {string[]} [options.attributes] - Attributes to retrieve: `['name', 'email', 'phone']`
 * @param {Object} [options.filter] - Filter condition: `{ start_date: { gt: '2020-01-01'}, team_id: { in: [1, 2, 3] } }`
 * @param {boolean} [options.condor] - Process filter condition using `OR` instead of the default `AND`
 * @param {Object} [options.nextkey] - Primary key of the first item this retrieval will evaluate
 * @param {boolean} [options.descending] - Traverse the sort key in descending order
 * @param {number} [options.limit] - Maximum number of items to evaluate before the filter condition
 * @param {boolean} [options.consistent] - Use a strongly consistent read. Not supported on Global Secondary Indexes.
 *
 * @returns {Object} Result `Object`
 * @property {boolean} result.success - The operation was successful
 * @property {Object[]} result.items - Items retrieved from the table or `[]` if no items was found
 * @property {number} result.count - Number of items retrieved
 * @property {number} result.scanned - Number of items evaluated
 * @property {Object} result.lastkey - Primary key of the last item evaluated
 * @property {Object} result.error - Error object if the operation was unsuccessful
 */
export async function scanIndex(tableName, indexName, { count, attributes, filter, condor, nextkey, descending, limit, consistent } = {}) {
  return await performRead(ScanCommand, tableName, { indexName, count, attributes, filter, condor, nextkey, descending, limit, consistent });
}

/**
 * Uses {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/dynamodb/command/ScanCommand/ | ScanCommand}
 * and scans a table and returns items with a count. If `attributes` are not provided the entire item is returned.
 *
 * The `filter` cannot include either the partition key or the sort key and can be: `eq`, `ne`, `gt`, `ge`, `lt`, `le`, `begins_with`, `between`, `in`, `contains`, `not_contains`, `null`, or `undefined`.
 *
 * You can use complex conditions such as `{ id: { eq: 123 }, name: { begins_with: 'a' } }` or `{ address: { null: true}, age: { undefined: false } }`
 *
 * You can also use simple conditions such as `{ id: 123 }` -> `{ id: { eq: 123 } }` or  `{ id: [1, 2, 3] }` -> `({ id: { in: [1, 2, 3] } })` and `{ id: undefined }` -> `{ id: { undefined: true } }`
 *
 * Once 1mb of data is read then the last evaluated item will have its key returned in `lastkey`. You can then use it as the `nextkey` in a subsequent queries to get more items.
 *
 * @async
 * @param {string} tableName - Table name
 * @param {Object} [options={}] - Optional parameters
 * @param {boolean} [options.count] - Only return the count without returning items
 * @param {string[]} [options.attributes] - Attributes to retrieve: `['name', 'email', 'phone']`
 * @param {Object} [options.filter] - Filter condition: `{ start_date: { gt: '2020-01-01'}, team_id: { in: [1, 2, 3] } }`
 * @param {boolean} [options.condor] - Process filter condition using `OR` instead of the default `AND`
 * @param {Object} [options.nextkey] - Primary key of the first item this retrieval will evaluate
 * @param {boolean} [options.descending] - Traverse the sort key in descending order
 * @param {number} [options.limit] - Maximum number of items to evaluate before the filter condition
 * @param {boolean} [options.consistent] - Use a strongly consistent read. Not supported on Global Secondary Indexes.
 *
 * @returns {Object} Result `Object`
 * @property {boolean} result.success - The operation was successful
 * @property {Object[]} result.items - Items retrieved from the table or `[]` if no items was found
 * @property {number} result.count - Number of items retrieved
 * @property {number} result.scanned - Number of items evaluated
 * @property {Object} result.lastkey - Primary key of the last item evaluated
 * @property {Object} result.error - Error object if the operation was unsuccessful
 */
export async function scanTable(tableName, { count, attributes, filter, condor, nextkey, descending, limit, consistent } = {}) {
  return await performRead(ScanCommand, tableName, { count, attributes, filter, condor, nextkey, descending, limit, consistent });
}

/**
 * Uses {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/dynamodb/command/UpdateItemCommand/ | UpdateItemCommand}
 * and either creates a new item or updates attributes on an existing item.
 *
 * NOTE: Any attribute values set to `undefined`, or any "empty" values such as `''`, `{}`, `[]`, or `NaN` will delete the attribute on the existing item.
 * Setting the value to `null` will set the attribute to `null` in DynamoDB. Setting the value to `false` or `0` will set the attribute to `{"BOOL": false}` or `{"N": "0"}` in on the item.
 *
 * @async
 * @param {string} tableName - Table name
 * @param {Object} key - Primary key of the item you want to create or replace: `{ partition: 'abc', sort: 123 }`
 * @param {Object} attributes - Attributes you want to update. .Set the value to `undefined` to delete the attribute on an existing item
 * @param {Object} [options={}] - Optional parameters
 * @param {Object} [options.exists] - Exists condition: `{ partition: 'abc', sort: 123 }`
 * @param {Object} [options.condition] - Expected condition: `{ partition: { eq: 'abc'}, sort: { gt: 123 } }`
 * @param {boolean} [options.condor] - Process expected condition using `OR` instead of the default `AND`
 * @param {string} [options.returns] - What to return on successful write with default being 'none', allowed values: `'all_old'`, `'all_new'`, `'updated_old'`, `'updated_new'`, and `'none'`
 *
 * @returns {Object} Result `Object`
 * @property {boolean} result.success - The operation was successful
 * @property {Object} result.item - Item retrieved from the table or `undefined` if no item was found
 * @property {Object} result.error - Error object if the operation was unsuccessful
 */
export async function updateItem(tableName, key, attributes, { exists, condition, condor, returns } = {}) {
  const expectedOperation = exists || condition
    ? exists
      ? formatExistsMap(exists)
      : formatConditionsMap(condition)
    : undefined;

  const request = formatRequest({
    TableName: tableName,
    Key: key,
    AttributeUpdates: formatAttributeUpdates(attributes),
    Expected: expectedOperation,
    ConditionalOperator: (condor ? 'OR' : undefined),
    ReturnValues: returns?.toUpperCase(),
  });

  try {
    const response = await docClient.send(new UpdateCommand(request));
    return {
      request,
      success: true,
      item: response.Attributes,
    };
  }
  catch (error) {
    return { request, error };
  }
}

/**
 * Uses {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/dynamodb/command/UpdateItemCommand/ | UpdateItemCommand}
 * and only creates a new item using an exists condition. If the item already exists it will return an error.
 *
 * NOTE: Any attribute values set to `undefined`, or any "empty" values such as `''`, `{}`, `[]`, or `NaN` will delete the attribute on the existing item.
 * Setting the value to `null` will set the attribute to `null` in DynamoDB. Setting the value to `false` or `0` will set the attribute to `{"BOOL": false}` or `{"N": "0"}` in on the item.
 *
 * @async
 * @param {string} tableName - Table name
 * @param {Object} key - Primary key of the item you want to create or replace: `{ partition: 'abc', sort: 123 }`
 * @param {Object} attributes - Attributes you want to update. .Set the value to `undefined` to delete the attribute on an existing item
 * @param {Object} [options={}] - Optional parameters
 * @param {string} [options.returns] - What to return on successful write with default being 'none', allowed values: `'all_new'`, and `'none'`
 *
 * @returns {Object} Result `Object`
 * @property {boolean} result.success - The operation was successful
 * @property {Object} result.item - Item retrieved from the table or `undefined` if no item was found
 * @property {Object} result.error - Error object if the operation was unsuccessful
 */
export async function createItem(tableName, key, attributes, { returns } = {}) {
  const exists = Object.keys(key).reduce((memo, k) => {
    memo[k] = false;
    return memo;
  }, {});

  return await updateItem(tableName, key, attributes, { exists, returns });
}

/**
 * Uses {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/dynamodb/command/UpdateItemCommand/ | UpdateItemCommand}
 * and only updates an existing item using an exists condition. If the item does not exist it will return an error.
 *
 * NOTE: Any attribute values set to `undefined`, or any "empty" values such as `''`, `{}`, `[]`, or `NaN` will delete the attribute on the existing item.
 * Setting the value to `null` will set the attribute to `null` in DynamoDB. Setting the value to `false` or `0` will set the attribute to `{"BOOL": false}` or `{"N": "0"}` in on the item.
 *
 * @async
 * @param {string} tableName - Table name
 * @param {Object} key - Primary key of the item you want to create or replace: `{ partition: 'abc', sort: 123 }`
 * @param {Object} attributes - Attributes you want to update. Set the value to `undefined` to delete the attribute on an existing item
 * @param {Object} [options={}] - Optional parameters
 * @param {string} [options.returns] - What to return on successful write with default being 'none', allowed values: `'all_old'`, `'all_new'`, `'updated_old'`, `'updated_new'`, and `'none'`
 *
 * @returns {Object} Result `Object`
 * @property {boolean} result.success - The operation was successful
 * @property {Object} result.item - Item retrieved from the table or `undefined` if no item was found
 * @property {Object} result.error - Error object if the operation was unsuccessful
 */
export async function amendItem(tableName, key, attributes, { returns } = {}) {
  const exists = key;

  return await updateItem(tableName, key, attributes, { exists, returns });
}

/**
 * Uses {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/dynamodb/command/PutItemCommand/ | PutItemCommand}
 * and creates or replaces the entire item with the provided key.
 *
 * NOTE: Any attribute values set to `undefined`, or any "empty" values such as `''`, `{}`, `[]`, or `NaN` be not be saved to the item.
 * Setting the value to `null` will set the attribute to `null` in DynamoDB. Setting the value to `false` or `0` will set the attribute to `{"BOOL": false}` or `{"N": "0"}` on the item.
 *
 * @async
 * @param {string} tableName - Table name
 * @param {Object} item - The item you want to create or replace.
 * @param {Object} [options={}] - Optional parameters
 * @param {Object} [options.exists] - Exists condition: `{ partition: 'abc', sort: 123 }`
 * @param {Object} [options.condition] - Expected condition: `{ partition: { eq: 'abc'}, sort: { gt: 123 } }`
 * @param {boolean} [options.condor] - Process expected condition using `OR` instead of the default `AND`
 * @param {string} [options.returns] - What to return on successful write with default being 'none', allowed values: `'all_old'`, and `'none'`
 *
 * @returns {Object} Result `Object`
 * @property {boolean} result.success - The operation was successful
 * @property {Object} result.item - Item retrieved from the table or `undefined` if no item was found
 * @property {Object} result.error - Error object if the operation was unsuccessful
 */
export async function putItem(tableName, item, { exists, condition, condor, returns } = {}) {
  const expectedOperation = exists || condition
    ? exists
      ? formatExistsMap(exists)
      : formatConditionsMap(condition)
    : undefined;

  const request = formatRequest({
    TableName: tableName,
    Item: formatPutItem(item),
    Expected: expectedOperation,
    ConditionalOperator: (condor ? 'OR' : undefined),
    ReturnValues: returns?.toUpperCase(),
  });

  try {
    const response = await docClient.send(new PutCommand(request));
    return {
      request,
      success: true,
      item: response.Attributes,
    };
  }
  catch (error) {
    return { request, error };
  }
}

/**
 * Uses {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/dynamodb/command/DeleteItemCommand/ | DeleteItemCommand}
 * and deletes the item with the provided key.
 *
 * @async
 * @param {string} tableName - Table name
 * @param {Object} key - Primary key of the item you want to delete: `{ partition: 'abc', sort: 123 }`
 * @param {Object} [options={}] - Optional parameters
 * @param {Object} [options.exists] - Exists condition: `{ partition: 'abc', sort: 123 }`
 * @param {Object} [options.condition] - Expected condition: `{ partition: { eq: 'abc'}, sort: { gt: 123 } }`
 * @param {boolean} [options.condor] - Process expected condition using `OR` instead of the default `AND`
 * @param {string} [options.returns] - What to return on successful write with default being 'none', allowed values: `'all_old', and 'none'`
 *
 * @returns {Object} Result `Object`
 * @property {boolean} result.success - The operation was successful
 * @property {Object} result.item - Item retrieved from the table or `undefined` if no item was found
 * @property {Object} result.error - Error object if the operation was unsuccessful
 */
export async function deleteItem(tableName, key, { exists, condition, condor, returns } = {}) {
  const expectedOperation = exists || condition
    ? exists
      ? formatExistsMap(exists)
      : formatConditionsMap(condition)
    : undefined;

  const request = formatRequest({
    TableName: tableName,
    Key: key,
    Expected: expectedOperation,
    ConditionalOperator: (condor ? 'OR' : undefined),
    ReturnValues: returns?.toUpperCase(),
  });

  try {
    const response = await docClient.send(new DeleteCommand(request));
    return {
      request,
      success: true,
      item: response.Attributes,
    };
  }
  catch (error) {
    return { request, error };
  }
}

/**
 * Uses {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/dynamodb/command/DeleteItemCommand/ | DeleteItemCommand}
 * and deletes the item if it exists using an exists condition. If the item does not exist it will return an error.
 *
 * @async
 * @param {string} tableName - Table name
 * @param {Object} key - Primary key of the item you want to delete: `{ partition: 'abc', sort: 123 }`
 * @param {Object} [options={}] - Optional parameters
 * @param {string} [options.returns] - What to return on successful write with default being 'none', allowed values: `'all_old'`, and `'none'`
 *
 * @returns {Object} Result `Object`
 * @property {boolean} result.success - The operation was successful
 * @property {Object} result.item - Item retrieved from the table or `undefined` if no item was found
 * @property {Object} result.error - Error object if the operation was unsuccessful
 */
export async function removeItem(tableName, key, { returns } = {}) {
  return await deleteItem(tableName, key, { exists: key, returns });
}

/**
 * Uses {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/dynamodb/command/BatchWriteItemCommand/ | BatchWriteItemCommand}
 * and puts up to 25 items when given an array of items.
 *
 * If more than 25 items are requested a `ValidationException` error is raised, so this function slices off the first 25 and ignores the rest.
 * If more than 16mb of data is written or if an item fails to be written, DynamoDB will return the additional and failed items as `unprocessed`. You can then retry another request with these items.
 *
 * NOTE: The batchPutItem function does not support conditions or returns, as such it is not possible to prevent overwriting existing items or returning the values of items that are overwritten.
 *
 * @async
 * @param {string} tableName - Table name
 * @param {Object[]} items - The items you want to create or replace
 *
 * @returns {Object} Result `Object`
 * @property {boolean} result.success - The operation was successful
 * @property {Object} result.unprocessed - Unprocessed items that were not written
 * @property {Object} result.error - Error object if the operation was unsuccessful
 */
export async function batchPutItem(tableName, items) {
  const request = formatRequest({
    RequestItems: {
      // NOTE: BatchWriteItem can only take a maximum of 25 items
      [tableName]: items.slice(0, 25).map(item => ({
        PutRequest: {
          Item: formatPutItem(item),
        },
      })),
    },
  });

  try {
    const response = await docClient.send(new BatchWriteCommand(request));
    return {
      request,
      success: true,
      unprocessed: response.UnprocessedItems[tableName],
    };
  }
  catch (error) {
    return { request, error };
  }
}

/**
 * Uses {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/dynamodb/command/BatchWriteItemCommand/ | BatchWriteItemCommand}
 * and deletes up to 25 items when given an array of item keys.
 *
 * If more than 25 items are requested a `ValidationException` error is raised, so this function slices off the first 25 and ignores the rest.
 * If an item fails to be deleted, DynamoDB will return the failed keys as `unprocessed`. You can then retry another request with these keys.
 *
 * NOTE: The batchDeleteItem function does not support conditions or returns, as such it is not possible to know if an item exists before deleting it or returning the values of an item that is deleted.
 *
 * @async
 * @param {string} tableName - Table name
 * @param {Object[]} items - The items you want to create or replace
 *
 * @returns {Object} Result `Object`
 * @property {boolean} result.success - The operation was successful
 * @property {Object} result.unprocessed - Unprocessed items that were not written
 * @property {Object} result.error - Error object if the operation was unsuccessful
 */
export async function batchDeleteItem(tableName, keys) {
  const request = formatRequest({
    RequestItems: {
      // NOTE: BatchWriteItem can only take a maximum of 25 keys
      [tableName]: keys.slice(0, 25).map(key => ({
        DeleteRequest: {
          Key: formatPutItem(key),
        },
      })),
    },
  });

  try {
    const response = await docClient.send(new BatchWriteCommand(request));
    return {
      request,
      success: true,
      unprocessed: response.UnprocessedItems[tableName],
    };
  }
  catch (error) {
    return { request, error };
  }
}

/**
 * Uses {@link https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/dynamodb/command/DescribeTableCommand/ | DescribeTableCommand}
 * and deletes the item if it exists using an exists condition. If the item does not exist it will return an error.
 *
 * @async
 * @param {string} tableName - Table name
 *
 * @returns {Object} Result `Object`
 * @property {boolean} result.success - The operation was successful
 * @property {Object} result.table - Object that contains table information
 * @property {string} result.table.arn - Table ARN
 * @property {string} result.table.name - Table name
 * @property {number} result.table.size - Table size in bytes
 * @property {number} result.table.count - Number of items in the table
 * @property {string} result.table.status - Table status
 * @property {Object} result.table.keys - The HASH (partition) and RANGE (sort) key of the table
 * @property {Object} result.table.index - Object that contains index information
 * @property {Object} result.table.index.arn - Index ARN
 * @property {Object} result.table.index.size - Index size in bytes
 * @property {Object} result.table.index.count - Number of items in the index
 * @property {Object} result.table.index.status - Index status
 * @property {Object} result.table.index.keys - The HASH (partition) and RANGE (sort) key of the index
 * @property {Object} result.table.index.attributes - Attributes projected into the index
 * @property {Object} result.error - Error object if the operation was unsuccessful
 */
export async function describeTable(tableName) {
  try {
    const response = await ddbClient.send(new DescribeTableCommand({
      TableName: tableName,
    }));

    const indexes = response.Table.GlobalSecondaryIndexes?.reduce((memo, index) => {
      const name = index.IndexName;

      memo[name] = {
        arn: index.IndexArn,
        size: index.IndexSizeBytes,
        count: index.ItemCount,
        status: index.IndexStatus,
        keys: index.KeySchema.reduce((memo, { AttributeName, KeyType }) => {
          memo[KeyType] = AttributeName;
          return memo;
        }, {}),
        attributes: index.Projection?.NonKeyAttributes,
      };

      return memo;
    }, {});

    return {
      success: true,
      table: {
        arn: response.Table.TableArn,
        size: response.Table.TableSizeBytes,
        count: response.Table.ItemCount,
        status: response.Table.TableStatus,
        keys: response.Table.KeySchema.reduce((memo, { AttributeName, KeyType }) => {
          memo[KeyType] = AttributeName;
          return memo;
        }, {}),
      },
      indexes,
    };
  }
  catch (error) {
    return { error };
  }
}

async function performRead(command, tableName, { indexName, condition, count, attributes, filter, condor, nextkey, descending, limit, consistent } = {}) {
  // NOTE: Query operations uses 'QueryFilter' and Scan operations use 'ScanFilter'
  const filterOperation = command.name === 'QueryCommand' ? 'QueryFilter' : 'ScanFilter';

  const request = formatRequest({
    TableName: tableName,
    Select: (count ? 'COUNT' : undefined),
    AttributesToGet: attributes,
    IndexName: indexName,
    KeyConditions: formatConditionsMap(condition),
    [filterOperation]: formatConditionsMap(filter),
    ConditionalOperator: (condor ? 'OR' : undefined),
    ExclusiveStartKey: nextkey,
    ScanIndexForward: descending ? !descending : undefined,
    Limit: limit,
    ConsistentRead: consistent,
  });

  try {
    const response = await docClient.send(new command(request));

    return {
      request,
      success: true,
      items: response.Items,
      count: response.Count,
      scanned: response.ScannedCount,
      lastkey: response.LastEvaluatedKey,
    };
  }
  catch (error) {
    return { request, error };
  }
}

function formatRequest(input) {
  // Remove all `undefined` values from the request object.
  return Object.entries(input).reduce((memo, [key, val]) => {
    if (typeof val !== 'undefined') memo[key] = val;
    return memo;
  }, {});
}

function formatExistsMap(query) {
  if (!query) return;

  return Object.entries(query).reduce((memo, [key, val]) => {
    val === false
      ? memo[key] = { Exists: val }
      : memo[key] = { Value: val };
    return memo;
  }, {});
}

function formatConditionsMap(query) {
  if (!query) return;

  let queryConditions = {};

  for (const [key, cond] of Object.entries(query)) {
    // Receiving a complex condition: { id: { eq: 123 } }
    if (isPlainObject(cond)) {
      // NOTE: DynamoDB always requires AttributeValueList to be a list even if it's a single value.
      for (const [op, attr] of Object.entries(cond)) {
        // Multi-parameter condition: { id: { in: [1, 2, 3] } } | { id: { between: [1, 10] } }
        if (Array.isArray(attr)) {
          queryConditions[key] = {
            AttributeValueList: attr,
            ComparisonOperator: op.toUpperCase(),
          };
        }
        else {
          if ((op.toLowerCase() === 'undefined') || (op.toLowerCase() === 'null')) {
            // Undefined conditions: { id: { undefined: true } } | { id: { undefined: false } }
            // NOTE: On DynamoDB `NULL` and `NOT_NULL` are really `undefined` and `defined`!
            if ((op.toLowerCase() === 'undefined')) {
              const oper = attr ? 'NULL' : 'NOT_NULL';
              queryConditions[key] = {
                AttributeValueList: [],
                ComparisonOperator: oper,
              };
            }
            // Null conditions: { id: { null: true } } | { id: { null: false } }
            // NOTE: This will check if the attribute exists but is `null`!
            else {
              const comp = attr ? 'EQ' : 'NE';
              queryConditions[key] = {
                AttributeValueList: [null],
                ComparisonOperator: comp,
              };
            }
          }
          // Single-parameter condition: { id: { eq: 123 } } | { id: { ne: 456 } }
          else {
            if ((op.toLocaleLowerCase() === 'eq' || op.toLocaleLowerCase() === 'ne') && isUndefined(attr)) {
              const oper = op.toLocaleLowerCase() === 'eq' ? 'NULL' : 'NOT_NULL';
              queryConditions[key] = {
                AttributeValueList: [],
                ComparisonOperator: oper,
              };
            }
            else {
              queryConditions[key] = {
                AttributeValueList: [attr],
                ComparisonOperator: op.toUpperCase(),
              };
            }
          }
        }
      }
    }
    // Receiving a simple condition: { id: 123 }
    else {
      // Assumes multi-parameter `in`: { id: [1, 2, 3] } -> { id: { in: [1, 2, 3] } }
      if (Array.isArray(cond)) {
        queryConditions[key] = {
          AttributeValueList: cond,
          ComparisonOperator: 'IN',
        };
      }
      else {
        // Assumes an undefined condition: { id: undefined } } -> { id: { undefined: true } }
        // NOTE: On DynamoDB `NULL` and `NOT_NULL` are really `undefined` and `defined`!
        if (isUndefined(cond)) {
          queryConditions[key] = {
            AttributeValueList: [],
            ComparisonOperator: 'NULL',
          };
        }
        // Assumes single-parameter `eq` { id: 123 } -> { id: { eq: 123 } } | { id: null } -> { id: { eq: null } }
        else {
          queryConditions[key] = {
            AttributeValueList: [cond],
            ComparisonOperator: 'EQ',
          };
        }
      }
    }
  }
  return queryConditions;
}

function formatPutItem(item) {
  if (!item) return;

  return Object.entries(item).reduce((memo, [key, value]) => {
    if (isUndefined(value) || isBlankString(value) || isEmptyBinary(value) || isEmptyObject(value) || isEmptyArray(value) || isNaN(value)) {
      // Skip the attribute if the value is undefined, {}, [], '', or NaN
    }
    else {
      // Put the attribute if it is any valid value including 0, false, and null
      memo[key] = value;
    }
    return memo;
  }, {});
}

function formatAttributeUpdates(attributes) {
  if (!attributes) return;

  let attributeUpdates = {};

  for (const [key, value] of Object.entries(attributes)) {
    // Delete attribute if the value is undefined, {}, [], '', or NaN
    if (isUndefined(value) || isBlankString(value) || isEmptyBinary(value) || isEmptyObject(value) || isEmptyArray(value) || isNaN(value)) {
      attributeUpdates[key] = {
        Action: 'DELETE',
      };
    }
    // Put the attribute if it is any valid value including 0, false, and null
    else {
      attributeUpdates[key] = {
        Action: 'PUT',
        Value: value,
      };
    }
  }
  return attributeUpdates;
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function isEmptyObject(value) {
  return isPlainObject(value) && Object.keys(value).length === 0;
}
function isEmptyArray(value) {
  return Array.isArray(value) && value.length === 0;
}
function isEmptyBinary(value) {
  return value instanceof Blob && value.size === 0;
}
function isBlankString(value) {
  return typeof value === 'string' && value.length === 0;
}
function isUndefined(value) {
  return typeof value === 'undefined';
}
function isNaN(value) {
  return Number.isNaN(value);
}
