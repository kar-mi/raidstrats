import './styles.css';
import { mount } from 'svelte';
import App from './components/app/App.svelte';

mount(App, { target: document.getElementById('root')! });
