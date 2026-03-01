/** Permite importar imágenes PNG como módulos en TypeScript */
declare module '*.png' {
  import {ImageSourcePropType} from 'react-native';
  const value: ImageSourcePropType;
  export default value;
}
