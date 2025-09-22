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
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function ActivityReports() {
  const [reports, setReports] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [userSession, setUserSession] = useState(null);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    selectedEmployee: 'all',
  });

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
      await loadEmployees(sessionData.company_id);
      await loadReports(sessionData.company_id);
    } catch (error) {
      console.error('Error:', error);
      router.replace('/');
    }
  };

  const loadEmployees = async (companyId) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/users/${companyId}`);
      const data = await response.json();
      setEmployees(data);
    } catch (error) {
      console.error('Error loading employees:', error);
    }
  };

  const loadReports = async (companyId, filterParams = {}) => {
    try {
      setLoading(true);
      
      let url = `${BACKEND_URL}/api/time-entries/${companyId}`;
      const params = new URLSearchParams();
      
      if (filterParams.startDate) {
        params.append('start_date', filterParams.startDate);
      }
      if (filterParams.endDate) {
        params.append('end_date', filterParams.endDate);
      }
      
      if (params.toString()) {
        url += `?${params.toString()}`;
      }

      const response = await fetch(url);
      const entries = await response.json();
      
      // Process entries into reports
      const processedReports = processEntriesIntoReports(entries, filterParams.selectedEmployee);
      setReports(processedReports);
    } catch (error) {
      console.error('Error loading reports:', error);
      Alert.alert('Error', 'No se pudieron cargar los reportes');
    } finally {
      setLoading(false);
    }
  };

  const processEntriesIntoReports = (entries, selectedEmployeeId) => {
    const reports = [];
    const groupedByUserAndDate = {};

    // Filter by employee if selected
    const filteredEntries = selectedEmployeeId && selectedEmployeeId !== 'all'
      ? entries.filter(entry => entry.user_id === selectedEmployeeId)
      : entries;

    // Group entries by user and date
    filteredEntries.forEach(entry => {
      const key = `${entry.user_id}-${entry.date}`;
      if (!groupedByUserAndDate[key]) {
        groupedByUserAndDate[key] = [];
      }
      groupedByUserAndDate[key].push(entry);
    });

    // Process each group
    Object.entries(groupedByUserAndDate).forEach(([key, userEntries]) => {
      const [userId, date] = key.split('-');
      const employee = employees.find(emp => emp.id === userId);
      
      if (!employee) return;

      // Sort entries by timestamp
      const sortedEntries = userEntries.sort((a, b) => 
        new Date(a.timestamp) - new Date(b.timestamp)
      );

      // Calculate worked hours
      let totalMinutes = 0;
      let entryCount = 0;
      let exitCount = 0;

      for (let i = 0; i < sortedEntries.length; i += 2) {
        const entryTime = sortedEntries[i];
        const exitTime = sortedEntries[i + 1];
        
        if (entryTime && entryTime.type === 'entry') {
          entryCount++;
          if (exitTime && exitTime.type === 'exit') {
            exitCount++;
            const start = new Date(entryTime.timestamp);
            const end = new Date(exitTime.timestamp);
            totalMinutes += (end - start) / (1000 * 60);
          }
        }
      }

      const hours = Math.floor(totalMinutes / 60);
      const minutes = Math.floor(totalMinutes % 60);

      const firstEntry = sortedEntries.find(e => e.type === 'entry');
      const lastExit = sortedEntries.reverse().find(e => e.type === 'exit');

      reports.push({
        id: key,
        employeeName: `${employee.name} ${employee.surname}`,
        date: new Date(date).toLocaleDateString(),
        firstEntry: firstEntry ? new Date(firstEntry.timestamp).toLocaleTimeString() : 'N/A',
        lastExit: lastExit ? new Date(lastExit.timestamp).toLocaleTimeString() : 'Aún trabajando',
        totalHours: `${hours}h ${minutes}m`,
        totalMinutes: Math.floor(totalMinutes),
        entryCount,
        exitCount,
        isComplete: entryCount === exitCount,
      });
    });

    return reports.sort((a, b) => new Date(b.date) - new Date(a.date));
  };

  const handleApplyFilters = () => {
    loadReports(userSession.company_id, filters);
    setShowFilterModal(false);
  };

  const handleClearFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      selectedEmployee: 'all',
    });
    loadReports(userSession.company_id);
    setShowFilterModal(false);
  };

  const exportReports = () => {
    Alert.alert(
      'Exportar Reportes',
      'Esta funcionalidad permitirá exportar los reportes a Excel o PDF',
      [{ text: 'OK' }]
    );
  };

  const renderReport = ({ item }) => (
    <View style={styles.reportCard}>
      <View style={styles.reportHeader}>
        <Text style={styles.employeeName}>{item.employeeName}</Text>
        <View style={[
          styles.statusBadge,
          { backgroundColor: item.isComplete ? '#4CAF50' : '#FF9800' }
        ]}>
          <Text style={styles.statusText}>
            {item.isComplete ? 'Completo' : 'Incompleto'}
          </Text>
        </View>
      </View>

      <View style={styles.reportDetails}>
        <View style={styles.reportRow}>
          <Text style={styles.reportLabel}>Fecha:</Text>
          <Text style={styles.reportValue}>{item.date}</Text>
        </View>
        
        <View style={styles.reportRow}>
          <Text style={styles.reportLabel}>Primera entrada:</Text>
          <Text style={styles.reportValue}>{item.firstEntry}</Text>
        </View>
        
        <View style={styles.reportRow}>
          <Text style={styles.reportLabel}>Última salida:</Text>
          <Text style={styles.reportValue}>{item.lastExit}</Text>
        </View>
        
        <View style={styles.reportRow}>
          <Text style={styles.reportLabel}>Tiempo total:</Text>
          <Text style={[styles.reportValue, styles.totalHours]}>{item.totalHours}</Text>
        </View>
        
        <View style={styles.reportRow}>
          <Text style={styles.reportLabel}>Entradas/Salidas:</Text>
          <Text style={styles.reportValue}>{item.entryCount}/{item.exitCount}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Consulta Actividad</Text>
        <TouchableOpacity onPress={() => setShowFilterModal(true)} style={styles.filterButton}>
          <Ionicons name="filter" size={24} color="#333" />
        </TouchableOpacity>
      </View>

      {/* Stats Summary */}
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{reports.length}</Text>
          <Text style={styles.statLabel}>Registros</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>
            {Math.round(reports.reduce((sum, r) => sum + r.totalMinutes, 0) / 60)}h
          </Text>
          <Text style={styles.statLabel}>Total Horas</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>
            {reports.filter(r => r.isComplete).length}
          </Text>
          <Text style={styles.statLabel}>Completos</Text>
        </View>
      </View>

      {/* Reports List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.loadingText}>Cargando reportes...</Text>
        </View>
      ) : (
        <FlatList
          data={reports}
          renderItem={renderReport}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={64} color="#ccc" />
              <Text style={styles.emptyText}>No hay reportes disponibles</Text>
              <Text style={styles.emptySubtext}>
                Aplica filtros para buscar actividad específica
              </Text>
            </View>
          }
        />
      )}

      {/* Export Button */}
      {reports.length > 0 && (
        <TouchableOpacity style={styles.exportButton} onPress={exportReports}>
          <Ionicons name="download" size={20} color="white" />
          <Text style={styles.exportButtonText}>Exportar Reportes</Text>
        </TouchableOpacity>
      )}

      {/* Filter Modal */}
      <Modal
        visible={showFilterModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowFilterModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filtros de Búsqueda</Text>
              <TouchableOpacity onPress={() => setShowFilterModal(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalContent}>
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Fecha Inicio (YYYY-MM-DD)</Text>
                <TextInput
                  style={styles.input}
                  value={filters.startDate}
                  onChangeText={(text) => setFilters({ ...filters, startDate: text })}
                  placeholder="2024-01-01"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Fecha Fin (YYYY-MM-DD)</Text>
                <TextInput
                  style={styles.input}
                  value={filters.endDate}
                  onChangeText={(text) => setFilters({ ...filters, endDate: text })}
                  placeholder="2024-12-31"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Empleado</Text>
                <View style={styles.pickerContainer}>
                  <Text style={styles.pickerText}>
                    {filters.selectedEmployee === 'all' 
                      ? 'Todos los empleados'
                      : employees.find(emp => emp.id === filters.selectedEmployee)?.name || 'Seleccionar'
                    }
                  </Text>
                </View>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.clearButton]}
                  onPress={handleClearFilters}
                >
                  <Text style={styles.clearButtonText}>Limpiar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalButton, styles.applyButton]}
                  onPress={handleApplyFilters}
                >
                  <Text style={styles.applyButtonText}>Aplicar</Text>
                </TouchableOpacity>
              </View>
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
  filterButton: {
    padding: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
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
  listContainer: {
    padding: 16,
  },
  reportCard: {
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
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  employeeName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: 'white',
  },
  reportDetails: {
    gap: 8,
  },
  reportRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reportLabel: {
    fontSize: 14,
    color: '#666',
  },
  reportValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  totalHours: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4CAF50',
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
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4CAF50',
    margin: 16,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 8,
    justifyContent: 'center',
    gap: 8,
  },
  exportButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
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
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#f9f9f9',
  },
  pickerText: {
    fontSize: 16,
    color: '#333',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  clearButton: {
    backgroundColor: '#f5f5f5',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  clearButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: 'bold',
  },
  applyButton: {
    backgroundColor: '#4CAF50',
  },
  applyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});