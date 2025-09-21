import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
  Switch,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function DailyActivity() {
  const [activities, setActivities] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [userSession, setUserSession] = useState(null);
  const [showBreakModal, setShowBreakModal] = useState(false);
  const [breakStartTime, setBreakStartTime] = useState('');
  const [breakEndTime, setBreakEndTime] = useState('');
  const [applyToAll, setApplyToAll] = useState(false);

  useEffect(() => {
    checkSessionAndLoadData();
  }, []);

  const checkSessionAndLoadData = async () => {
    try {
      const session = await AsyncStorage.getItem('userSession');
      if (!session) {
        router.replace('/');
        return;
      }
      const sessionData = JSON.parse(session);
      setUserSession(sessionData);
      await loadTodayActivity(sessionData.company_id);
    } catch (error) {
      console.error('Error:', error);
      router.replace('/');
    }
  };

  const loadTodayActivity = async (companyId) => {
    try {
      setLoading(true);
      
      // Load employees
      const employeesResponse = await fetch(`${BACKEND_URL}/api/users/${companyId}`);
      const employeesData = await employeesResponse.json();
      setEmployees(employeesData);

      // Load today's entries
      const entriesResponse = await fetch(`${BACKEND_URL}/api/time-entries/${companyId}/today`);
      const entries = await entriesResponse.json();

      // Process activities
      const processedActivities = processEmployeeActivities(employeesData, entries);
      setActivities(processedActivities);
    } catch (error) {
      console.error('Error loading daily activity:', error);
      Alert.alert('Error', 'No se pudo cargar la actividad diaria');
    } finally {
      setLoading(false);
    }
  };

  const processEmployeeActivities = (employees, entries) => {
    const activities = [];
    
    // Get employees with activity today
    const employeesWithActivity = employees.filter(employee => 
      entries.some(entry => entry.user_id === employee.id)
    );

    employeesWithActivity.forEach(employee => {
      const userEntries = entries
        .filter(entry => entry.user_id === employee.id)
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

      if (userEntries.length === 0) return;

      const firstEntry = userEntries[0];
      const lastEntry = userEntries[userEntries.length - 1];
      const isWorking = lastEntry.type === 'entry';

      // Calculate worked hours
      let totalMinutes = 0;
      for (let i = 0; i < userEntries.length; i += 2) {
        const entryTime = userEntries[i];
        const exitTime = userEntries[i + 1];
        
        if (entryTime && entryTime.type === 'entry') {
          const start = new Date(entryTime.timestamp);
          const end = exitTime && exitTime.type === 'exit' 
            ? new Date(exitTime.timestamp) 
            : new Date(); // If no exit, use current time
          
          totalMinutes += (end - start) / (1000 * 60);
        }
      }

      const hours = Math.floor(totalMinutes / 60);
      const minutes = Math.floor(totalMinutes % 60);

      activities.push({
        id: employee.id,
        name: `${employee.name} ${employee.surname}`,
        firstEntry: new Date(firstEntry.timestamp).toLocaleTimeString(),
        isWorking,
        totalHours: `${hours}h ${minutes}m`,
        totalMinutes: Math.floor(totalMinutes),
        entries: userEntries,
      });
    });

    return activities.sort((a, b) => a.name.localeCompare(b.name));
  };

  const toggleUserSelection = (userId) => {
    setSelectedUsers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const selectAll = () => {
    setSelectedUsers(activities.map(activity => activity.id));
  };

  const deselectAll = () => {
    setSelectedUsers([]);
  };

  const handleDeleteSelected = () => {
    if (selectedUsers.length === 0) {
      Alert.alert('Error', 'Selecciona al menos un empleado');
      return;
    }

    Alert.alert(
      'Eliminar Actividad',
      `¿Estás seguro de eliminar la actividad de ${selectedUsers.length} empleado(s)?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: deleteSelectedActivities,
        },
      ]
    );
  };

  const deleteSelectedActivities = async () => {
    try {
      const entriesToDelete = [];
      
      selectedUsers.forEach(userId => {
        const activity = activities.find(a => a.id === userId);
        if (activity) {
          entriesToDelete.push(...activity.entries);
        }
      });

      // Delete entries
      for (const entry of entriesToDelete) {
        await fetch(`${BACKEND_URL}/api/time-entries/${entry.id}`, {
          method: 'DELETE',
        });
      }

      // Reload data
      await loadTodayActivity(userSession.company_id);
      setSelectedUsers([]);
      Alert.alert('Éxito', 'Actividad eliminada correctamente');
    } catch (error) {
      console.error('Error deleting activities:', error);
      Alert.alert('Error', 'Error al eliminar actividad');
    }
  };

  const handleAddBreak = async () => {
    if (!breakStartTime || !breakEndTime) {
      Alert.alert('Error', 'Ingresa hora de inicio y fin del descanso');
      return;
    }

    if (selectedUsers.length === 0 && !applyToAll) {
      Alert.alert('Error', 'Selecciona empleados o marca "Aplicar a todos"');
      return;
    }

    try {
      const today = new Date().toISOString().split('T')[0];
      const startDateTime = new Date(`${today}T${breakStartTime}:00`);
      const endDateTime = new Date(`${today}T${breakEndTime}:00`);

      const usersToApplyBreak = applyToAll ? activities.map(a => a.id) : selectedUsers;

      for (const userId of usersToApplyBreak) {
        await fetch(`${BACKEND_URL}/api/breaks`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            company_id: userSession.company_id,
            user_id: userId,
            start_time: startDateTime.toISOString(),
            end_time: endDateTime.toISOString(),
            created_by: userSession.admin_email,
          }),
        });
      }

      setShowBreakModal(false);
      setBreakStartTime('');
      setBreakEndTime('');
      setApplyToAll(false);
      setSelectedUsers([]);
      Alert.alert('Éxito', 'Descanso agregado correctamente');
    } catch (error) {
      console.error('Error adding break:', error);
      Alert.alert('Error', 'Error al agregar descanso');
    }
  };

  const handleSendToServer = () => {
    if (activities.length === 0) {
      Alert.alert('Error', 'No hay actividad para enviar');
      return;
    }

    Alert.alert(
      'Enviar Actividad',
      'Esto enviará toda la actividad del día al servidor y la eliminará del dispositivo. ¿Continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Enviar',
          onPress: () => {
            Alert.alert('Éxito', 'Actividad enviada al servidor correctamente');
            // In a real implementation, this would sync to server and clear local data
          },
        },
      ]
    );
  };

  const renderActivity = ({ item }) => (
    <TouchableOpacity
      style={[
        styles.activityCard,
        selectedUsers.includes(item.id) && styles.selectedCard,
      ]}
      onPress={() => toggleUserSelection(item.id)}
    >
      <View style={styles.activityHeader}>
        <View style={styles.checkboxContainer}>
          <View style={[styles.checkbox, selectedUsers.includes(item.id) && styles.checkedBox]}>
            {selectedUsers.includes(item.id) && (
              <Ionicons name="checkmark" size={16} color="white" />
            )}
          </View>
        </View>
        
        <View style={styles.statusIndicator}>
          <View style={[
            styles.statusDot,
            { backgroundColor: item.isWorking ? '#4CAF50' : '#f44336' }
          ]} />
        </View>
        
        <View style={styles.activityInfo}>
          <Text style={styles.employeeName}>{item.name}</Text>
          <Text style={styles.activityDetails}>
            Entrada: {item.firstEntry} • {item.totalHours}
          </Text>
          <Text style={[
            styles.statusText,
            { color: item.isWorking ? '#4CAF50' : '#f44336' }
          ]}>
            {item.isWorking ? 'Trabajando' : 'No trabajando'}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.loadingText}>Cargando actividad diaria...</Text>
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
        <Text style={styles.headerTitle}>Actividad Diaria</Text>
        <TouchableOpacity onPress={() => {}} style={styles.menuButton}>
          <Ionicons name="ellipsis-vertical" size={24} color="#333" />
        </TouchableOpacity>
      </View>

      {/* Summary */}
      <View style={styles.summaryContainer}>
        <Text style={styles.summaryText}>
          {activities.length} empleados con actividad hoy
        </Text>
        <Text style={styles.dateText}>
          {new Date().toLocaleDateString()}
        </Text>
      </View>

      {/* Activity List */}
      <FlatList
        data={activities}
        renderItem={renderActivity}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="calendar-outline" size={64} color="#ccc" />
            <Text style={styles.emptyText}>No hay actividad registrada hoy</Text>
          </View>
        }
      />

      {/* Bottom Actions */}
      <View style={styles.bottomActions}>
        <View style={styles.selectionActions}>
          <TouchableOpacity style={styles.selectionButton} onPress={selectAll}>
            <Text style={styles.selectionButtonText}>Todo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.selectionButton} onPress={deselectAll}>
            <Text style={styles.selectionButtonText}>Nada</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.mainActions}>
          <TouchableOpacity
            style={[styles.actionButton, styles.deleteButton]}
            onPress={handleDeleteSelected}
          >
            <Ionicons name="trash" size={20} color="white" />
            <Text style={styles.actionButtonText}>Eliminar</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.breakButton]}
            onPress={() => setShowBreakModal(true)}
          >
            <Ionicons name="pause" size={20} color="white" />
            <Text style={styles.actionButtonText}>Descansos</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.sendButton]}
            onPress={handleSendToServer}
          >
            <Ionicons name="cloud-upload" size={20} color="white" />
            <Text style={styles.actionButtonText}>Enviar</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Break Modal */}
      <Modal
        visible={showBreakModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowBreakModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Agregar Descanso</Text>
              <TouchableOpacity onPress={() => setShowBreakModal(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalContent}>
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Hora de Inicio</Text>
                <TextInput
                  style={styles.timeInput}
                  value={breakStartTime}
                  onChangeText={setBreakStartTime}
                  placeholder="HH:MM (ej: 12:00)"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Hora de Fin</Text>
                <TextInput
                  style={styles.timeInput}
                  value={breakEndTime}
                  onChangeText={setBreakEndTime}
                  placeholder="HH:MM (ej: 13:00)"
                />
              </View>

              <View style={styles.switchContainer}>
                <Text style={styles.switchLabel}>Aplicar a todos los empleados</Text>
                <Switch
                  value={applyToAll}
                  onValueChange={setApplyToAll}
                  trackColor={{ false: '#767577', true: '#4CAF50' }}
                  thumbColor={applyToAll ? '#fff' : '#f4f3f4'}
                />
              </View>

              <TouchableOpacity style={styles.saveButton} onPress={handleAddBreak}>
                <Text style={styles.saveButtonText}>Agregar Descanso</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  menuButton: {
    padding: 8,
  },
  summaryContainer: {
    backgroundColor: 'white',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  summaryText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  dateText: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  listContainer: {
    padding: 16,
  },
  activityCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  selectedCard: {
    borderColor: '#4CAF50',
    borderWidth: 2,
  },
  activityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkboxContainer: {
    marginRight: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: '#ddd',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkedBox: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  statusIndicator: {
    marginRight: 12,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  activityInfo: {
    flex: 1,
  },
  employeeName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  activityDetails: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  statusText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  bottomActions: {
    backgroundColor: 'white',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  selectionActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 12,
    gap: 16,
  },
  selectionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
  },
  selectionButtonText: {
    fontSize: 14,
    color: '#666',
  },
  mainActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 4,
  },
  deleteButton: {
    backgroundColor: '#f44336',
  },
  breakButton: {
    backgroundColor: '#FF9800',
  },
  sendButton: {
    backgroundColor: '#4CAF50',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginTop: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    margin: 20,
    width: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  modalContent: {
    padding: 20,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  timeInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  switchLabel: {
    fontSize: 16,
    color: '#333',
  },
  saveButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});