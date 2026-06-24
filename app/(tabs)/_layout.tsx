import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, font } from '../../src/theme';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

function icon(name: IoniconsName, focused: boolean) {
  return <Ionicons name={focused ? name : (name + '-outline') as IoniconsName} size={24} color={focused ? colors.primary : colors.textTer} />;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 0.5,
          height: 84,
          paddingBottom: 28,
          paddingTop: 10,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textTer,
        tabBarLabelStyle: { fontSize: 11, fontFamily: font.medium, marginTop: 2 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Home', tabBarIcon: ({ focused }) => icon('home', focused) }}
      />
      <Tabs.Screen
        name="transactions"
        options={{ title: 'Spends', tabBarIcon: ({ focused }) => icon('albums', focused) }}
      />
      <Tabs.Screen
        name="settings"
        options={{ title: 'Settings', tabBarIcon: ({ focused }) => icon('settings', focused) }}
      />
    </Tabs>
  );
}
