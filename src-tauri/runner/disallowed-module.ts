export function disallowed(name: string) {
  return {
    [name]: new Proxy(
      {},
      {
        // Return a function no matter what property is accessed
        get(target, prop) {
          // @ts-ignore
          return (...args) => {
            throw new Error(`Module '${name}' is not allowed`);
          };
        },
      }
    ),
  };
}
