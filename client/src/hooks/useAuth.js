// TEMPORARY placeholder: everyone is a visitor until the real AuthContext exists
// (F1–F3 client side, Ertuğrul: see docs/TASKS.md, task 1).
//
// The real useAuth() must return the same shape, because Navbar and the messaging pages use it:
//   { status: 'loading' | 'authenticated' | 'anonymous',
//     user: { id, name, email, department, phone } | null,
//     isLoggedIn, login(email, password), register(fields), logout(), updateUser(fields) }
const notReady = async () => {
  throw new Error('Login is not built yet');
};

export function useAuth() {
  return {
    status: 'anonymous',
    user: null,
    isLoggedIn: false,
    login: notReady,
    register: notReady,
    logout: () => {},
    updateUser: () => {},
  };
}
