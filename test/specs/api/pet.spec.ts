import { expect } from '@wdio/globals'
import { type ApiError, type Pet, PetApi } from '../../api/pet.api.js'
import { assertMatchesSchema } from '../../api/schema-validator.js'
import { aPet } from '../../data/test-data.js'

/** Swagger Petstore /pet: create, read, update, delete, plus contract (schema) checks. */
describe('API: Pet', () => {
    const petApi = new PetApi()
    const createdIds: number[] = []

    // Clean up every pet a test created, even when the test failed half way
    after(async () => {
        for (const id of createdIds) {
            await petApi.delete(id).catch(() => undefined)
        }
    })

    it('creates a pet and reads it back @smoke', async () => {
        const pet = aPet({ status: 'pending' })
        createdIds.push(pet.id)

        const created = await petApi.create(pet)
        expect(created.status).toBe(200)
        expect(created.body).toEqual(pet)
        assertMatchesSchema(created.body, 'pet.schema.json')

        // The shared Petstore can take a moment to show a new pet, so read with a short retry
        const fetched = await petApi.getByIdEventually(pet.id, 200)
        expect(fetched.status).toBe(200)
        expect(fetched.body).toEqual(pet)
    })

    it('updates the status of a pet', async () => {
        const pet = aPet()
        createdIds.push(pet.id)
        await petApi.create(pet)

        const updated = await petApi.update({ ...pet, status: 'sold' })

        expect(updated.status).toBe(200)
        expect((updated.body as Pet).status).toBe('sold')
    })

    it('deletes a pet, after which it is not found', async () => {
        const pet = aPet()
        await petApi.create(pet)

        const deleted = await petApi.delete(pet.id)
        expect(deleted.status).toBe(200)

        const fetched = await petApi.getByIdEventually(pet.id, 404)
        expect(fetched.status).toBe(404)
        assertMatchesSchema(fetched.body, 'api-error.schema.json')
        expect((fetched.body as ApiError).message).toBe('Pet not found')
    })

    it('returns 404 for an id that does not exist', async () => {
        const response = await petApi.getById(-1)

        expect(response.status).toBe(404)
        assertMatchesSchema(response.body, 'api-error.schema.json')
    })

    it('answers within 3 seconds', async () => {
        const response = await petApi.findByStatus('available')

        expect(response.status).toBe(200)
        expect(response.durationMs).toBeLessThan(3_000)
    })
})
