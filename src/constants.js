export const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export const namePattern = /^[a-zA-Z ]{3,}$/;

export const phonePattern = /^(?!([6-9])\1{9})[6-9][0-9]{9}$/;

export const passwordPattern =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;