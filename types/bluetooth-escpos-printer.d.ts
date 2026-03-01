/**
 * Declaraciones de tipos para @ccdilan/react-native-bluetooth-escpos-printer
 * Estos tipos cubren las APIs utilizadas en la app.
 */
declare module '@ccdilan/react-native-bluetooth-escpos-printer' {
  export const BluetoothManager: {
    isBluetoothEnabled(): Promise<boolean>;
    enableBluetooth(): Promise<string>;
    /** Devuelve JSON string con { paired: Device[], found: Device[] } */
    scanDevices(): Promise<string>;
    connect(address: string): Promise<void>;
    disconnect(address?: string): Promise<void>;
  };

  export const BluetoothEscposPrinter: {
    printText(text: string, options: Record<string, any>): Promise<void>;
    printBarCode(
      data: string,
      type: number,
      width: number,
      height: number,
      hriPosition: number,
      hriFont: number,
    ): Promise<void>;
    printQRCode(
      data: string,
      moduleSize: number,
      errorCorrectionLevel: number,
    ): Promise<void>;
    printPic(base64: string, options: {width: number}): Promise<void>;
  };

  export const BARCODETYPE: {
    UPC_A: number;
    UPC_E: number;
    JAN13: number;
    JAN8: number;
    CODE39: number;
    ITF: number;
    CODABAR: number;
    CODE93: number;
    CODE128: number;
  };

  export const ERROR_CORRECTION: {
    L: number;
    M: number;
    Q: number;
    H: number;
  };
}
