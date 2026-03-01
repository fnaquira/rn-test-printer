/**
 * BluetoothPrinterApp — Aplicación de impresión ESC/POS por Bluetooth
 * Stack: React Native 0.84.0 + @ccdilan/react-native-bluetooth-escpos-printer
 */

import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Alert,
  Platform,
  PermissionsAndroid,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  Image,
} from 'react-native';
import {
  BluetoothManager,
  BluetoothEscposPrinter,
  BARCODETYPE,
  ERROR_CORRECTION,
} from '@ccdilan/react-native-bluetooth-escpos-printer';

// Tipo para dispositivos Bluetooth descubiertos o emparejados
interface BluetoothDevice {
  name: string;
  address: string;
}

const App: React.FC = () => {
  const [bluetoothEnabled, setBluetoothEnabled] = useState<boolean>(false);
  const [scanning, setScanning] = useState<boolean>(false);
  const [devices, setDevices] = useState<BluetoothDevice[]>([]);
  const [connectedDevice, setConnectedDevice] = useState<BluetoothDevice | null>(null);
  const [connecting, setConnecting] = useState<boolean>(false);
  const [printing, setPrinting] = useState<string | null>(null);

  // Verificar estado de Bluetooth al montar el componente
  useEffect(() => {
    BluetoothManager.isBluetoothEnabled().then(
      (enabled: boolean) => {
        setBluetoothEnabled(enabled);
      },
      (_err: Error) => {
        setBluetoothEnabled(false);
      },
    );
  }, []);

  /**
   * Solicita permisos de Bluetooth y ubicación en runtime.
   * En Android 12+ (API 31) se piden BLUETOOTH_CONNECT y BLUETOOTH_SCAN.
   * En versiones anteriores se pide ACCESS_FINE_LOCATION.
   */
  const requestBluetoothPermissions = async (): Promise<boolean> => {
    if (Platform.OS !== 'android') {
      return true;
    }

    try {
      if (Platform.Version >= 31) {
        // Android 12+: permisos Bluetooth específicos
        const granted = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        ]);

        const allGranted =
          granted[PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT] ===
            PermissionsAndroid.RESULTS.GRANTED &&
          granted[PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN] ===
            PermissionsAndroid.RESULTS.GRANTED;

        if (!allGranted) {
          Alert.alert(
            'Permisos requeridos',
            'Se necesitan permisos de Bluetooth para buscar e imprimir.',
          );
          return false;
        }
        return true;
      } else {
        // Android < 12: se necesita ubicación para escanear BT
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Permiso de ubicación',
            message:
              'Se necesita acceso a ubicación para buscar dispositivos Bluetooth.',
            buttonPositive: 'Aceptar',
          },
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      }
    } catch (err) {
      console.warn('Error solicitando permisos:', err);
      return false;
    }
  };

  /** Activa el adaptador Bluetooth del dispositivo */
  const enableBluetooth = async (): Promise<void> => {
    try {
      const hasPermission = await requestBluetoothPermissions();
      if (!hasPermission) {return;}

      await BluetoothManager.enableBluetooth();
      setBluetoothEnabled(true);
      Alert.alert('Bluetooth', 'Bluetooth habilitado correctamente.');
    } catch (err: any) {
      // El usuario canceló o hubo error al habilitar
      Alert.alert('Error', `No se pudo habilitar Bluetooth: ${err.message || err}`);
    }
  };

  /** Escanea dispositivos Bluetooth emparejados y cercanos */
  const scanDevices = async (): Promise<void> => {
    try {
      const hasPermission = await requestBluetoothPermissions();
      if (!hasPermission) {return;}

      setScanning(true);
      setDevices([]);

      const result = await BluetoothManager.scanDevices();

      // scanDevices devuelve un JSON string con { paired: [...], found: [...] }
      const parsed = typeof result === 'string' ? JSON.parse(result) : result;
      const paired: BluetoothDevice[] = parsed.paired || [];
      const found: BluetoothDevice[] = parsed.found || [];

      // Unificar dispositivos, priorizando emparejados y evitando duplicados
      const allDevices: BluetoothDevice[] = [...paired];
      found.forEach((device: BluetoothDevice) => {
        if (!allDevices.some(d => d.address === device.address)) {
          allDevices.push(device);
        }
      });

      setDevices(allDevices);

      if (allDevices.length === 0) {
        Alert.alert('Búsqueda', 'No se encontraron dispositivos Bluetooth.');
      }
    } catch (err: any) {
      Alert.alert('Error', `Error al buscar dispositivos: ${err.message || err}`);
    } finally {
      setScanning(false);
    }
  };

  /** Conecta a un dispositivo Bluetooth por su dirección MAC */
  const connectToDevice = async (device: BluetoothDevice): Promise<void> => {
    try {
      setConnecting(true);
      await BluetoothManager.connect(device.address);
      setConnectedDevice(device);
      Alert.alert('Conectado', `Conectado a ${device.name || device.address}`);
    } catch (err: any) {
      Alert.alert(
        'Error de conexión',
        `No se pudo conectar a ${device.name || device.address}: ${err.message || err}`,
      );
      setConnectedDevice(null);
    } finally {
      setConnecting(false);
    }
  };

  /** Desconecta del dispositivo actual */
  const disconnect = async (): Promise<void> => {
    try {
      await BluetoothManager.disconnect(connectedDevice?.address);
      setConnectedDevice(null);
      Alert.alert('Desconectado', 'Impresora desconectada.');
    } catch (err: any) {
      Alert.alert('Error', `Error al desconectar: ${err.message || err}`);
    }
  };

  // ============ Funciones de impresión ============

  /** Imprime texto "Hola Mundo" */
  const printHelloWorld = async (): Promise<void> => {
    setPrinting('hola');
    try {
      await BluetoothEscposPrinter.printText('Hola Mundo\n\r', {});
      // Avance de papel para separar del corte
      await BluetoothEscposPrinter.printText('\n\r\n\r', {});
      Alert.alert('Impresión', 'Texto impreso correctamente.');
    } catch (err: any) {
      Alert.alert('Error', `Error al imprimir texto: ${err.message || err}`);
    } finally {
      setPrinting(null);
    }
  };

  /** Imprime un código de barras CODE128 */
  const printBarcode = async (): Promise<void> => {
    setPrinting('barcode');
    try {
      await BluetoothEscposPrinter.printBarCode(
        '123456789012',    // datos del código
        BARCODETYPE.CODE128, // tipo CODE128
        2,                 // ancho de barra (HRI width)
        72,                // altura en puntos
        0,                 // posición del texto HRI (0 = no mostrar)
        2,                 // font del HRI
      );
      await BluetoothEscposPrinter.printText('\n\r\n\r', {});
      Alert.alert('Impresión', 'Código de barras impreso correctamente.');
    } catch (err: any) {
      Alert.alert('Error', `Error al imprimir código de barras: ${err.message || err}`);
    } finally {
      setPrinting(null);
    }
  };

  /** Imprime un código QR */
  const printQRCode = async (): Promise<void> => {
    setPrinting('qr');
    try {
      await BluetoothEscposPrinter.printQRCode(
        'https://ejemplo.com', // contenido del QR
        8,                     // tamaño del módulo (1-16)
        ERROR_CORRECTION.H,    // nivel de corrección alto
      );
      await BluetoothEscposPrinter.printText('\n\r\n\r', {});
      Alert.alert('Impresión', 'Código QR impreso correctamente.');
    } catch (err: any) {
      Alert.alert('Error', `Error al imprimir QR: ${err.message || err}`);
    } finally {
      setPrinting(null);
    }
  };

  /**
   * Imprime una imagen desde assets/logo.png.
   * Se usa Image.resolveAssetSource para obtener el URI del recurso,
   * luego se convierte a base64 con fetch + blob.
   */
  const printImage = async (): Promise<void> => {
    setPrinting('image');
    try {
      // resolveAssetSource obtiene el URI del asset empaquetado
      const asset = Image.resolveAssetSource(require('./assets/logo.png'));

      // Descargar la imagen y convertirla a base64
      const response = await fetch(asset.uri);
      const blob = await response.blob();
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          // El resultado es "data:image/png;base64,XXXXX", extraemos solo el base64
          const result = reader.result as string;
          const base64Data = result.split(',')[1];
          resolve(base64Data);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

      // 384 es el ancho estándar en puntos para impresoras de 58mm
      await BluetoothEscposPrinter.printPic(base64, {width: 384});
      await BluetoothEscposPrinter.printText('\n\r\n\r', {});
      Alert.alert('Impresión', 'Imagen impresa correctamente.');
    } catch (err: any) {
      Alert.alert('Error', `Error al imprimir imagen: ${err.message || err}`);
    } finally {
      setPrinting(null);
    }
  };

  // Determina si los botones de impresión deben estar habilitados
  const canPrint = connectedDevice !== null && printing === null;

  /** Renderiza un dispositivo en la FlatList */
  const renderDevice = ({item}: {item: BluetoothDevice}) => {
    const isConnected = connectedDevice?.address === item.address;

    return (
      <TouchableOpacity
        style={[styles.deviceItem, isConnected && styles.deviceItemConnected]}
        onPress={() => !isConnected && connectToDevice(item)}
        disabled={connecting || isConnected}>
        <Text style={styles.deviceName}>{item.name || 'Sin nombre'}</Text>
        <Text style={styles.deviceAddress}>{item.address}</Text>
        {isConnected && <Text style={styles.connectedBadge}>CONECTADO</Text>}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#1a73e8" barStyle="light-content" />

      {/* Encabezado */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Bluetooth Printer</Text>
        <Text style={styles.headerSubtitle}>ESC/POS Thermal Printer</Text>
      </View>

      {/* Estado de conexión */}
      <View style={styles.statusBar}>
        <View
          style={[
            styles.statusDot,
            {backgroundColor: connectedDevice ? '#4caf50' : '#f44336'},
          ]}
        />
        <Text style={styles.statusText}>
          {connectedDevice
            ? `Conectado: ${connectedDevice.name || connectedDevice.address}`
            : 'Sin conexión'}
        </Text>
        {connectedDevice && (
          <TouchableOpacity onPress={disconnect} style={styles.disconnectBtn}>
            <Text style={styles.disconnectBtnText}>Desconectar</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Sección Bluetooth */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Bluetooth</Text>
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.btn, styles.btnPrimary]}
            onPress={enableBluetooth}
            disabled={bluetoothEnabled}>
            <Text style={styles.btnText}>
              {bluetoothEnabled ? 'BT Habilitado' : 'Habilitar Bluetooth'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.btn, styles.btnSecondary]}
            onPress={scanDevices}
            disabled={scanning}>
            <Text style={styles.btnText}>
              {scanning ? 'Buscando...' : 'Buscar Dispositivos'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Lista de dispositivos */}
      <View style={styles.deviceList}>
        <Text style={styles.sectionTitle}>
          Dispositivos ({devices.length})
        </Text>
        {scanning && <ActivityIndicator size="small" color="#1a73e8" />}
        {connecting && (
          <View style={styles.connectingRow}>
            <ActivityIndicator size="small" color="#ff9800" />
            <Text style={styles.connectingText}>Conectando...</Text>
          </View>
        )}
        <FlatList
          data={devices}
          keyExtractor={item => item.address}
          renderItem={renderDevice}
          ListEmptyComponent={
            !scanning ? (
              <Text style={styles.emptyText}>
                Pulsa "Buscar Dispositivos" para encontrar impresoras.
              </Text>
            ) : null
          }
          style={styles.flatList}
        />
      </View>

      {/* Botones de impresión */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Impresión</Text>

        <TouchableOpacity
          style={[styles.btn, styles.btnPrint, !canPrint && styles.btnDisabled]}
          onPress={printHelloWorld}
          disabled={!canPrint}>
          <Text style={styles.btnText}>
            {printing === 'hola' ? 'Imprimiendo...' : 'Imprimir Hola Mundo'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btn, styles.btnPrint, !canPrint && styles.btnDisabled]}
          onPress={printBarcode}
          disabled={!canPrint}>
          <Text style={styles.btnText}>
            {printing === 'barcode'
              ? 'Imprimiendo...'
              : 'Imprimir Código de Barras'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btn, styles.btnPrint, !canPrint && styles.btnDisabled]}
          onPress={printQRCode}
          disabled={!canPrint}>
          <Text style={styles.btnText}>
            {printing === 'qr' ? 'Imprimiendo...' : 'Imprimir Código QR'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btn, styles.btnPrint, !canPrint && styles.btnDisabled]}
          onPress={printImage}
          disabled={!canPrint}>
          <Text style={styles.btnText}>
            {printing === 'image' ? 'Imprimiendo...' : 'Imprimir Imagen'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#1a73e8',
    paddingTop: 48,
    paddingBottom: 16,
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#bbdefb',
    marginTop: 4,
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusText: {
    flex: 1,
    fontSize: 14,
    color: '#333333',
  },
  disconnectBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#f44336',
    borderRadius: 4,
  },
  disconnectBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  section: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
  },
  btn: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  btnPrimary: {
    backgroundColor: '#1a73e8',
    flex: 1,
  },
  btnSecondary: {
    backgroundColor: '#34a853',
    flex: 1,
  },
  btnPrint: {
    backgroundColor: '#ff9800',
  },
  btnDisabled: {
    backgroundColor: '#bdbdbd',
  },
  btnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  deviceList: {
    flex: 1,
    paddingHorizontal: 16,
  },
  flatList: {
    flex: 1,
  },
  deviceItem: {
    backgroundColor: '#ffffff',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  deviceItemConnected: {
    borderColor: '#4caf50',
    borderWidth: 2,
    backgroundColor: '#e8f5e9',
  },
  deviceName: {
    fontSize: 15,
    fontWeight: '500',
    color: '#212121',
  },
  deviceAddress: {
    fontSize: 12,
    color: '#757575',
    marginTop: 2,
  },
  connectedBadge: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#4caf50',
    marginTop: 4,
  },
  connectingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  connectingText: {
    marginLeft: 8,
    fontSize: 13,
    color: '#ff9800',
  },
  emptyText: {
    fontSize: 13,
    color: '#9e9e9e',
    textAlign: 'center',
    marginTop: 20,
  },
});

export default App;
