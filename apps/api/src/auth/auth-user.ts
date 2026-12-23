/** The logged-in person, as far as the API needs to know. */
export interface AuthUser {
  /** Stable id from the login provider ("sub"). */
  id: string;
  roles: string[];
}
