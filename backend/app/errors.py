class AppError(Exception):
    status_code = 400

    def __init__(self, detail: str):
        self.detail = detail
        super().__init__(detail)


class OrderNotFoundError(AppError):
    status_code = 404


class OrderConflictError(AppError):
    status_code = 409


class OrderValidationError(AppError):
    status_code = 422


class SessionError(AppError):
    status_code = 400


class InvoiceError(AppError):
    status_code = 500


class InvoiceUnavailableError(AppError):
    status_code = 404
