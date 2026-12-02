declare const process: {
  env: {
    REACT_APP_API_URL?: string;
    PUBLIC_URL?: string;
  };
};

declare module '*.module.css' {
  const classes: Record<string, string>;
  export default classes;
}

declare module '*.png' {
  const url: string;
  export default url;
}
