import { useRouter } from 'expo-router';
import { View, Text, TouchableOpacity,StyleSheet } from 'react-native';

export default function RoleSelector() {
  const router = useRouter();

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000', // El fondo negro que usas
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 40,
  },
  btn: {
    backgroundColor: '#9e2323', // El guinda del CBTis
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 10,
    marginVertical: 10,
    width: '80%',
    alignItems: 'center',
  },
  btnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  }
});

  return (
    <View style={styles.container}>
      <Text style={styles.title}>BIENVENIDO AL CBTIS 149</Text>
      
      <TouchableOpacity 
        style={styles.btn} 
        onPress={() => router.push({ pathname: './login', params: { rol: 'alumno' } })}
      >
        <Text>SOY ALUMNO</Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.btn} 
        onPress={() => router.push({ pathname: './login', params: { rol: 'maestro' } })}
      >
        <Text>SOY MAESTRO</Text>
      </TouchableOpacity>
    </View>
  );
}