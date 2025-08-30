export default class GeneralException extends Error {
    public httpStatus: number;
    public additionalFields: { [key: string]: string };

    constructor(status: number, message: string, additionalFields: { [key: string]: string }) {
        super(message);
        this.httpStatus = status;
        this.message = message;
        this.additionalFields = additionalFields;
    }
}
