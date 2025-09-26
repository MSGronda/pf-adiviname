interface BackendError {
    error_message: string;
    error_description?: string;
    status?: number;
}

export function parseBackendError(error: any): BackendError {
    const status = error?.response?.status;
    const data = error?.response?.data.error;

    return {
        error_message: data?.error || 'unknown_error',
        error_description: data?.error_description || 'Unexpected error',
        status,
    };
}
