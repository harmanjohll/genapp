import {
  createModel,
  optional,
  primaryKey,
  type ExtractType,
} from '#/lib/dynamodb'

// Holds the shared lists of the desk (src/server/desk-store.ts). Written with
// transactions there, so only the table is created through this model.
const DeskRecordSchema = {
  id: primaryKey(),
  data: optional(String, ''),
}

const DeskRecord = createModel(DeskRecordSchema, 'DeskRecord')

export default DeskRecord

export type DeskRecordData = ExtractType<typeof DeskRecordSchema>
