import * as dynamodb from './dynamodb';

import { AWS_DYNAMODB_SESSION_TABLE_NAME } from 'astro:env/server';

const ddbTableName = AWS_DYNAMODB_SESSION_TABLE_NAME;

export async function getSession(id) {
  const { item, error } = await dynamodb.getItem(ddbTableName, { id }, { consistent: true });

  return item
    ? {
        ...item,
        actionUpdate: actionUpdateSession(id),
        delete: deleteSession(id),
      }
    : { error };
}

export async function createSession(id, { csrfToken, idToken, accessToken, expiresAt } = {}) {
  const { error } = await dynamodb.putItem(ddbTableName, { id, csrfToken, idToken, accessToken, expiresAt });
  if (error) throw error;
}

function actionUpdateSession(id) {
  return async function (actionName, actionResultSerialized) {
    const { error } = await dynamodb.updateItem(ddbTableName, { id }, { actionName, actionResultSerialized });
    if (error) throw error;
  };
}

function deleteSession(id) {
  return async function () {
    await dynamodb.deleteItem(ddbTableName, { id });
  };
}
