import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Camera } from 'expo-camera';
import { BarCodeScanner } from 'expo-barcode-scanner';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function Scanner() {
  const [hasPermission, setHasPermission] = useState(null);
  const [scanning, setScanning] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [userSession, setUserSession] = useState(null);

  useEffect(() => {
    getCameraPermissions();
    checkSession();
  }, []);

  const getCameraPermissions = async () => {
    const { status } = await BarCodeScanner.requestPermissionsAsync();
    setHasPermission(status === 'granted');
  };

  const checkSession = async () => {
    try {
      const session = await AsyncStorage.getItem('userSession');
      if (!session) {
        router.replace('/');
        return;
      }
      setUserSession(JSON.parse(session));
    } catch (error) {
      console.error('Error checking session:', error);
      router.replace('/');
    }
  };

  const handleBarCodeScanned = async ({ type, data }) => {
    if (!scanning || processing) return;
    
    setScanning(false);
    setProcessing(true);

    try {
      // First, verify the QR code exists
      const userResponse = await fetch(`${BACKEND_URL}/api/users/qr/${data}`);
      
      if (!userResponse.ok) {
        Alert.alert('Error', 'Código QR no válido', [
          {
            text: 'OK',
            onPress: () => {
              setScanning(true);
              setProcessing(false);
            },
          },
        ]);
        return;
      }

      const userData = await userResponse.json();

      // Check if user belongs to same company
      if (userData.company_id !== userSession.company_id) {
        Alert.alert('Error', 'Este empleado no pertenece a tu empresa', [
          {
            text: 'OK',
            onPress: () => {
              setScanning(true);
              setProcessing(false);
            },
          },
        ]);
        return;
      }

      // Check last entry to determine if this should be entry or exit
      const today = new Date().toISOString().split('T')[0];
      const entriesResponse = await fetch(
        `${BACKEND_URL}/api/time-entries/${userSession.company_id}?date=${today}`
      );
      const entries = await entriesResponse.json();

      // Find last entry for this user today
      const userEntries = entries
        .filter(entry => entry.user_id === userData.id)
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      const entryType = (!userEntries.length || userEntries[0].type === 'exit') ? 'entry' : 'exit';

      // Create time entry
      const timeEntryResponse = await fetch(`${BACKEND_URL}/api/time-entries`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          company_id: userSession.company_id,
          user_id: userData.id,
          type: entryType,
        }),
      });

      if (timeEntryResponse.ok) {
        const entryTypeText = entryType === 'entry' ? 'ENTRADA' : 'SALIDA';
        const time = new Date().toLocaleTimeString();
        
        Alert.alert(
          'Fichaje Registrado',
          `${entryTypeText} registrada para:\n${userData.name} ${userData.surname}\nHora: ${time}`,
          [
            {
              text: 'OK',
              onPress: () => {
                setScanning(true);
                setProcessing(false);
              },
            },
          ]
        );
      } else {
        throw new Error('Error creating time entry');
      }

    } catch (error) {
      console.error('Error processing QR:', error);
      Alert.alert('Error', 'Error al procesar el fichaje. Inténtalo de nuevo.', [
        {
          text: 'OK',
          onPress: () => {
            setScanning(true);
            setProcessing(false);
          },
        },
      ]);
    }
  };

  if (hasPermission === null) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.loadingText}>Solicitando permisos de cámara...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (hasPermission === false) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <Ionicons name="camera-outline" size={64} color="#ccc" />
          <Text style={styles.errorText}>No se pudo acceder a la cámara</Text>
          <Text style={styles.errorSubtext}>
            Para usar el escáner QR, necesitas dar permisos de cámara a la aplicación
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={getCameraPermissions}
          >
            <Text style={styles.retryButtonText}>Solicitar Permisos</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Escáner QR</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Camera View */}
      <View style={styles.cameraContainer}>
        <BarCodeScanner
          onBarCodeScanned={scanning ? handleBarCodeScanned : undefined}
          style={styles.camera}
        />
        
        {/* Overlay */}
        <View style={styles.overlay}>
          <View style={styles.scanArea}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
          </View>
        </View>

        {/* Instructions */}
        <View style={styles.instructionsContainer}>
          <Text style={styles.instructionsText}>
            {processing 
              ? 'Procesando fichaje...' 
              : scanning 
                ? 'Apunta la cámara al código QR del empleado'
                : 'Toca para escanear otro código'
            }
          </Text>
          
          {processing && (
            <ActivityIndicator size="small" color="white" style={styles.processingIndicator} />
          )}
        </View>
      </View>

      {/* Bottom Controls */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={[styles.scanButton, !scanning && styles.scanButtonDisabled]}
          onPress={() => {
            setScanning(true);
            setProcessing(false);
          }}
          disabled={processing}
        >
          <Ionicons name="scan" size={24} color="white" />
          <Text style={styles.scanButtonText}>
            {scanning ? 'Escaneando...' : 'Escanear de Nuevo'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  errorText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#666',
    textAlign: 'center',
    marginTop: 16,
  },
  errorSubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    padding: 16,
    paddingTop: 20,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  placeholder: {
    width: 40,
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanArea: {
    width: 250,
    height: 250,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: '#4CAF50',
    borderWidth: 3,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  topRight: {
    top: 0,
    right: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  instructionsContainer: {
    position: 'absolute',
    bottom: 100,
    left: 20,
    right: 20,
    alignItems: 'center',
  },
  instructionsText: {
    color: 'white',
    fontSize: 16,
    textAlign: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: 12,
    borderRadius: 8,
  },
  processingIndicator: {
    marginTop: 12,
  },
  bottomContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    padding: 20,
    alignItems: 'center',
  },
  scanButton: {
    backgroundColor: '#4CAF50',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  scanButtonDisabled: {
    backgroundColor: '#666',
  },
  scanButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});