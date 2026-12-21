import { model, models, deleteModel, type Model, type Schema } from "mongoose";

/**
 * Registers a Mongoose model once. In development the dev server keeps the old
 * model in memory across code reloads, so a field added to a schema would be
 * silently dropped on save until a restart: there we always rebuild it from the
 * current schema. In production the cached model is reused.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- any schema; callers give the document type
export function defineModel<T>(name: string, schema: Schema<any>): Model<T> {
  if (process.env.NODE_ENV !== "production" && models[name]) deleteModel(name);
  return (models[name] ?? model(name, schema)) as unknown as Model<T>;
}
