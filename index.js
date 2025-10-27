/**
 * @format
 */

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import WifiApp from './WifiApp';   
import TwoPortentaDemo from './TwoPortentaDemo'; 

import { Buffer } from 'buffer';

global.Buffer = global.Buffer || Buffer;
AppRegistry.registerComponent('PortentaBLEApp', () => TwoPortentaDemo);



