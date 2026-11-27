/** Ошибка с HTTP-статусом: обработчик ошибок отдаёт клиенту { error } с этим кодом. */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const notFound = (what = "Не найдено") => new HttpError(404, what);
export const badRequest = (msg: string) => new HttpError(400, msg);
