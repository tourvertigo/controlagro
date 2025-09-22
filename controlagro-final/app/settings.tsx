import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  TextInput,
  Switch,
  ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function Settings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userSession, setUserSession] = useState(null);
  const [settings, setSettings] = useState({
    work_hours_alert: 8,
    monthly_days_alert: 23,
  });

  useEffect(() => {
    checkSessionAndLoadSettings();
  }, []);

  const checkSessionAndLoadSettings = async () => {
    try {
      const session = await AsyncStorage.getItem('userSession');
      if (!session) {
        router.replace('/');
        return;
      }
      const sessionData = JSON.parse(session);
      setUserSession(sessionData);
      await loadSettings(sessionData.company_id);
    } catch (error) {
      console.error('Error:', error);
      router.replace('/');
    }
  };

  const loadSettings = async (companyId) => {
    try {
      setLoading(true);
      const response = await fetch(`${BACKEND_URL}/api/settings/${companyId}`);
      const data = await response.json();
      setSettings(data);
    } catch (error) {
      console.error('Error loading settings:', error);
      Alert.alert('Error', 'No se pudieron cargar las configuraciones');
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    try {
      setSaving(true);
      const response = await fetch(`${BACKEND_URL}/api/settings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          company_id: userSession.company_id,
          work_hours_alert: settings.work_hours_alert,
          monthly_days_alert: settings.monthly_days_alert,
        }),
      });

      if (response.ok) {
        Alert.alert('Éxito', 'Configuraciones guardadas correctamente');
      } else {
        Alert.alert('Error', 'Error al guardar configuraciones');
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      Alert.alert('Error', 'Error de conexión');
    } finally {
      setSaving(false);
    }
  };

  const clearLocalData = () => {
    Alert.alert(
      'Eliminar Datos Locales',
      'Esto eliminará todos los datos almacenados localmente en el dispositivo. Los datos en el servidor no se verán afectados. ¿Continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              // Clear all local storage except user session
              const session = await AsyncStorage.getItem('userSession');
              await AsyncStorage.clear();
              if (session) {
                await AsyncStorage.setItem('userSession', session);
              }
              Alert.alert('Éxito', 'Datos locales eliminados correctamente');
            } catch (error) {
              console.error('Error clearing local data:', error);
              Alert.alert('Error', 'Error al eliminar datos locales');
            }
          },
        },
      ]
    );
  };

  const syncWithServer = () => {
    Alert.alert(
      'Sincronizar con Servidor',
      'Esta funcionalidad sincronizará los datos locales con el servidor central.',
      [{ text: 'OK' }]
    );
  };

  const showAppInfo = () => {
    Alert.alert(
      'Información de la App',
      'ControlAgro v1.0.0\nSistema de Control Horario\n\nDesarrollado para gestión de jornadas laborales con código QR.',
      [{ text: 'OK' }]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.loadingText}>Cargando configuraciones...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ajustes</Text>
        <TouchableOpacity
          onPress={saveSettings}
          style={styles.saveButton}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator size="small" color="#4CAF50" />
          ) : (
            <Ionicons name="checkmark" size={24} color="#4CAF50" />
          )}
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollContainer}>
        {/* Alert Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Alertas</Text>
          <Text style={styles.sectionDescription}>
            Configura las alertas automáticas para el control de jornadas
          </Text>

          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Alerta de Horas Diarias</Text>
              <Text style={styles.settingDescription}>
                Notificar cuando un empleado supere las horas configuradas
              </Text>
            </View>
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.numberInput}
                value={settings.work_hours_alert.toString()}
                onChangeText={(text) => 
                  setSettings({ ...settings, work_hours_alert: parseInt(text) || 0 })
                }
                keyboardType="numeric"
                maxLength={2}
              />
              <Text style={styles.inputUnit}>horas</Text>
            </View>
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Alerta de Días Mensuales</Text>
              <Text style={styles.settingDescription}>
                Notificar cuando un empleado supere los días trabajados por mes
              </Text>
            </View>
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.numberInput}
                value={settings.monthly_days_alert.toString()}
                onChangeText={(text) => 
                  setSettings({ ...settings, monthly_days_alert: parseInt(text) || 0 })
                }
                keyboardType="numeric"
                maxLength={2}
              />
              <Text style={styles.inputUnit}>días</Text>
            </View>
          </View>
        </View>

        {/* Data Management */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Gestión de Datos</Text>
          
          <TouchableOpacity style={styles.actionItem} onPress={syncWithServer}>
            <View style={styles.actionIcon}>
              <Ionicons name="sync" size={24} color="#2196F3" />
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.actionLabel}>Sincronizar con Servidor</Text>
              <Text style={styles.actionDescription}>
                Sincronizar datos locales con el servidor central
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#ccc" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionItem} onPress={clearLocalData}>
            <View style={styles.actionIcon}>
              <Ionicons name="trash" size={24} color="#f44336" />
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.actionLabel}>Eliminar Datos Locales</Text>
              <Text style={styles.actionDescription}>
                Eliminar todos los datos almacenados en el dispositivo
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#ccc" />
          </TouchableOpacity>
        </View>

        {/* Company Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Información de Empresa</Text>
          
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Empresa:</Text>
            <Text style={styles.infoValue}>{userSession?.company_name}</Text>
          </View>
          
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Administrador:</Text>
            <Text style={styles.infoValue}>{userSession?.admin_email}</Text>
          </View>
        </View>

        {/* App Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Acerca de la App</Text>
          
          <TouchableOpacity style={styles.actionItem} onPress={showAppInfo}>
            <View style={styles.actionIcon}>
              <Ionicons name="information-circle" size={24} color="#607D8B" />
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.actionLabel}>Información de la App</Text>
              <Text style={styles.actionDescription}>
                Versión, desarrollador y detalles técnicos
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#ccc" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionItem} 
            onPress={() => router.push('/help')}
          >
            <View style={styles.actionIcon}>
              <Ionicons name="help-circle" size={24} color="#4CAF50" />
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.actionLabel}>Ayuda y Soporte</Text>
              <Text style={styles.actionDescription}>
                Documentación y soporte técnico
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#ccc" />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'white',
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  saveButton: {
    padding: 8,
  },
  scrollContainer: {
    flex: 1,
  },
  section: {
    backgroundColor: 'white',
    marginBottom: 16,
    paddingVertical: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#666',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  settingInfo: {
    flex: 1,
    marginRight: 16,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    color: '#666',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  numberInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 8,
    fontSize: 16,
    textAlign: 'center',
    width: 60,
    backgroundColor: '#f9f9f9',
  },
  inputUnit: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  actionIcon: {
    marginRight: 16,
  },
  actionInfo: {
    flex: 1,
  },
  actionLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  actionDescription: {
    fontSize: 14,
    color: '#666',
  },
  infoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  infoLabel: {
    fontSize: 16,
    color: '#666',
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
});