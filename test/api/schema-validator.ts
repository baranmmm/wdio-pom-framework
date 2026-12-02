import fs from 'node:fs'
import path from 'node:path'
import { Ajv, type ValidateFunction } from 'ajv'
import { ROOT } from '../helpers/configuration.js'
import { Reporter } from '../helpers/reporter.js'

const SCHEMA_DIR = path.join(ROOT, 'test', 'resources', 'schemas')
const ajv = new Ajv({ allErrors: true, strict: false })
const cache = new Map<string, ValidateFunction>()

/**
 * Checks a response body against a JSON Schema in test/resources/schemas (the twin of JsonSchemaChecker).
 * A contract check: it catches a renamed field, a wrong type or an extra field that an equality check misses.
 * Throws with every violation listed, so one run shows all the differences.
 */
export function assertMatchesSchema(body: unknown, schemaFile: string): void {
    let validate = cache.get(schemaFile)
    if (!validate) {
        const schema = JSON.parse(fs.readFileSync(path.join(SCHEMA_DIR, schemaFile), 'utf8'))
        validate = ajv.compile(schema)
        cache.set(schemaFile, validate)
    }
    if (!validate(body)) {
        const problems = (validate.errors ?? [])
            .map((error) => `${error.instancePath || '(root)'} ${error.message}`)
            .join('\n')
        Reporter.attachText(`Schema violations (${schemaFile})`, problems)
        throw new Error(`Body does not match ${schemaFile}:\n${problems}`)
    }
}
