import { ApiClient, type ApiResponse } from './api-client.js'

export interface Pet {
    id: number
    name: string
    photoUrls: string[]
    category?: { id?: number, name?: string }
    tags?: Array<{ id?: number, name?: string }>
    status?: 'available' | 'pending' | 'sold'
}

export interface ApiError {
    code: number
    type: string
    message: string
}

/** The /pet endpoints of the Swagger Petstore, the twin of PetApiClient in the Java framework. */
export class PetApi {
    constructor(private readonly client = new ApiClient()) {}

    create(pet: Pet): Promise<ApiResponse<Pet>> {
        return this.client.post<Pet>('pet', pet)
    }

    update(pet: Pet): Promise<ApiResponse<Pet>> {
        return this.client.put<Pet>('pet', pet)
    }

    getById(id: number): Promise<ApiResponse<Pet | ApiError>> {
        return this.client.get<Pet | ApiError>(`pet/${id}`)
    }

    findByStatus(status: Pet['status']): Promise<ApiResponse<Pet[]>> {
        return this.client.get<Pet[]>(`pet/findByStatus?status=${status}`)
    }

    delete(id: number): Promise<ApiResponse<ApiError>> {
        return this.client.delete<ApiError>(`pet/${id}`)
    }

    /**
     * The public Petstore is shared and sometimes slow to show a new pet. Retries the GET until it
     * returns the expected status, instead of failing on the first read.
     */
    async getByIdEventually(id: number, expectedStatus: number, attempts = 5): Promise<ApiResponse<Pet | ApiError>> {
        let response = await this.getById(id)
        for (let attempt = 1; attempt < attempts && response.status !== expectedStatus; attempt++) {
            await new Promise((resolve) => setTimeout(resolve, 1_000))
            response = await this.getById(id)
        }
        return response
    }
}
