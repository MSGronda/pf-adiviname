interface BackendError {
    error: string;
    error_description?: string;
    status?: number;
  }
  
  export function parseBackendError(error: any): BackendError {
    const status = error?.response?.status;
    const data = error?.response?.data;
    // console.log(error)
  
    return {
      error: data?.error || 'unknown_error',
      error_description: data?.error_description || 'Unexpected error',
      status,
    };
  }
  