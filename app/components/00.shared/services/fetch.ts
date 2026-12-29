type Query = Record<string, string | number | boolean | null | undefined>
type Body = Record<string, unknown> | FormData
type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

interface ApiOptions {
  baseURL: string
  method: Method
  query?: Query
  body?: Body
  headers?: HeadersInit
  credentials: 'include'
  cache: 'no-store'
  redirect: 'error'
  retry: 0
  timeout: number
}

export type ApiTransport = (path: string, options: ApiOptions) => Promise<unknown>

function errorStatus(error: unknown) {
  if (typeof error === 'object' && error !== null && 'statusCode' in error)
    return error.statusCode
}

export function createApiClient(base: string, transport: ApiTransport) {
  async function request<T>(
    method: Method,
    path: string,
    options: Pick<ApiOptions, 'query' | 'body' | 'headers'> = {},
  ): Promise<T> {
    if (!path.startsWith('/') || path.startsWith('//'))
      throw new Error('API path должен начинаться с /')

    try {
      return await transport(path, {
        baseURL: base,
        method,
        ...options,
        credentials: 'include',
        cache: 'no-store',
        redirect: 'error',
        retry: 0,
        timeout: 15000,
      }) as T
    }
    catch (error) {
      const status = errorStatus(error)

      if (status === 401)
        throw new Error('Сессия недействительна. Локальные данные сохранены.')

      if (typeof status === 'number' && status >= 400)
        throw new Error('Сервер не смог выполнить запрос. Попробуйте позже.')

      throw new Error('Не удалось связаться с API. Проверьте интернет и настройки cookie.')
    }
  }

  return {
    getReq: <T>(
      path: string,
      query?: Query,
      headers?: HeadersInit,
    ) => request<T>(
      'GET',
      path,
      { query, headers },
    ),

    postReq: <T>(
      path: string,
      body?: Body,
      headers?: HeadersInit,
    ) => request<T>(
      'POST',
      path,
      { body, headers },
    ),

    putReq: <T>(
      path: string,
      body?: Body,
      headers?: HeadersInit,
    ) => request<T>(
      'PUT',
      path,
      { body, headers },
    ),

    delReq: <T>(
      path: string,
      query?: Query,
      headers?: HeadersInit,
    ) => request<T>(
      'DELETE',
      path,
      { query, headers },
    ),

  }
}

export type ApiClient = ReturnType<typeof createApiClient>
