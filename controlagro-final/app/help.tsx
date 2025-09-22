import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Linking,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function Help() {
  const openHelpWebsite = () => {
    Linking.openURL('https://ayuda.controlagro.es').catch((err) => {
      Alert.alert('Error', 'No se pudo abrir el enlace de ayuda');
    });
  };

  const sendEmail = (subject) => {
    const email = 'soporte@controlagro.es';
    const url = `mailto:${email}?subject=${encodeURIComponent(subject)}`;
    Linking.openURL(url).catch((err) => {
      Alert.alert('Error', 'No se pudo abrir el cliente de correo');
    });
  };

  const faqItems = [
    {
      question: '¿Cómo crear un nuevo empleado?',
      answer: 'Ve a la sección "Empleados", pulsa el botón + y completa los datos del empleado. Se generará automáticamente un código QR único.',
    },
    {
      question: '¿Cómo funciona el fichaje con QR?',
      answer: 'Los empleados muestran su código QR. Usa "Entrada/Salida" para escanearlo. El sistema detecta automáticamente si es entrada o salida.',
    },
    {
      question: '¿Cómo agregar descansos?',
      answer: 'En "Actividad Diaria", selecciona empleados, pulsa "Descansos" e introduce las horas de inicio y fin.',
    },
    {
      question: '¿Cómo enviar datos al servidor?',
      answer: 'En "Actividad Diaria", pulsa "Enviar" para sincronizar la jornada completa con el servidor central.',
    },
    {
      question: '¿Qué hacer si no funciona el escáner QR?',
      answer: 'Verifica que la app tenga permisos de cámara. Limpia la lente y asegúrate de que haya buena iluminación.',
    },
  ];

  const supportOptions = [
    {
      title: 'Sitio Web de Ayuda',
      description: 'Documentación completa y tutoriales',
      icon: 'globe-outline',
      color: '#4CAF50',
      action: openHelpWebsite,
    },
    {
      title: 'Soporte Técnico',
      description: 'Contactar al equipo de soporte',
      icon: 'mail-outline',
      color: '#2196F3',
      action: () => sendEmail('Soporte Técnico - ControlAgro'),
    },
    {
      title: 'Reportar Bug',
      description: 'Informar sobre errores o problemas',
      icon: 'bug-outline',
      color: '#FF9800',
      action: () => sendEmail('Reporte de Bug - ControlAgro'),
    },
    {
      title: 'Sugerir Mejora',
      description: 'Proponer nuevas funcionalidades',
      icon: 'bulb-outline',
      color: '#9C27B0',
      action: () => sendEmail('Sugerencia de Mejora - ControlAgro'),
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ayuda</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollContainer}>
        {/* App Info */}
        <View style={styles.section}>
          <View style={styles.appInfoContainer}>
            <View style={styles.appIconContainer}>
              <Ionicons name="time-outline" size={48} color="#4CAF50" />
            </View>
            <Text style={styles.appName}>ControlAgro</Text>
            <Text style={styles.appVersion}>Versión 1.0.0</Text>
            <Text style={styles.appDescription}>
              Sistema de Control Horario con Código QR
            </Text>
          </View>
        </View>

        {/* Quick Start */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Inicio Rápido</Text>
          
          <View style={styles.stepContainer}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>1</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Crear Empleados</Text>
              <Text style={styles.stepDescription}>
                Ve a "Empleados" y agrega a tu personal con sus datos básicos
              </Text>
            </View>
          </View>

          <View style={styles.stepContainer}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>2</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Generar Códigos QR</Text>
              <Text style={styles.stepDescription}>
                Cada empleado tendrá un QR único que puede compartir vía WhatsApp
              </Text>
            </View>
          </View>

          <View style={styles.stepContainer}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>3</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Comenzar Fichaje</Text>
              <Text style={styles.stepDescription}>
                Usa "Entrada/Salida" para escanear QR y registrar jornadas
              </Text>
            </View>
          </View>

          <View style={styles.stepContainer}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>4</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Gestionar Actividad</Text>
              <Text style={styles.stepDescription}>
                Revisa "Actividad Diaria" y envía datos al servidor al final del día
              </Text>
            </View>
          </View>
        </View>

        {/* FAQ */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preguntas Frecuentes</Text>
          
          {faqItems.map((item, index) => (
            <View key={index} style={styles.faqItem}>
              <Text style={styles.faqQuestion}>{item.question}</Text>
              <Text style={styles.faqAnswer}>{item.answer}</Text>
            </View>
          ))}
        </View>

        {/* Support Options */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Soporte y Contacto</Text>
          
          {supportOptions.map((option, index) => (
            <TouchableOpacity
              key={index}
              style={styles.supportItem}
              onPress={option.action}
            >
              <View style={[styles.supportIcon, { backgroundColor: option.color }]}>
                <Ionicons name={option.icon as any} size={24} color="white" />
              </View>
              <View style={styles.supportContent}>
                <Text style={styles.supportTitle}>{option.title}</Text>
                <Text style={styles.supportDescription}>{option.description}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#ccc" />
            </TouchableOpacity>
          ))}
        </View>

        {/* Contact Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Información de Contacto</Text>
          
          <View style={styles.contactItem}>
            <Ionicons name="mail" size={20} color="#666" />
            <Text style={styles.contactText}>soporte@controlagro.es</Text>
          </View>
          
          <View style={styles.contactItem}>
            <Ionicons name="globe" size={20} color="#666" />
            <Text style={styles.contactText}>www.controlagro.es</Text>
          </View>
          
          <View style={styles.contactItem}>
            <Ionicons name="help-circle" size={20} color="#666" />
            <Text style={styles.contactText}>ayuda.controlagro.es</Text>
          </View>
        </View>

        {/* Legal */}
        <View style={styles.section}>
          <Text style={styles.legalText}>
            © 2024 ControlAgro. Todos los derechos reservados.
          </Text>
          <Text style={styles.legalText}>
            Desarrollado para la gestión eficiente de jornadas laborales.
          </Text>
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
  placeholder: {
    width: 40,
  },
  scrollContainer: {
    flex: 1,
  },
  section: {
    backgroundColor: 'white',
    marginBottom: 16,
    padding: 20,
  },
  appInfoContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  appIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#f0f8f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  appName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  appVersion: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
  },
  appDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  stepContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  stepNumber: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  stepNumberText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  stepDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  faqItem: {
    marginBottom: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  faqQuestion: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  faqAnswer: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  supportItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  supportIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  supportContent: {
    flex: 1,
  },
  supportTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  supportDescription: {
    fontSize: 14,
    color: '#666',
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  contactText: {
    fontSize: 16,
    color: '#666',
    marginLeft: 12,
  },
  legalText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginBottom: 4,
  },
});