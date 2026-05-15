import kitActionHandler from '@kit/middleware/action';

export default async function actionHandler(context, next) {
  return await kitActionHandler(context, next);
};
