/** Client-side checks; the server also rejects compromised passwords. */
export function validateNewPassword(username: string, currentPassword: string, newPassword: string, confirmation: string): boolean {
  return newPassword.length >= 8 && newPassword.length <= 128 &&
    newPassword !== currentPassword && newPassword === confirmation &&
    (!username || !newPassword.toLocaleLowerCase().includes(username.toLocaleLowerCase()))
}
