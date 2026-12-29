import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import '@fontsource-variable/inter'
import './assets/main.css'
import '@fontsource/cormorant-garamond/700.css'
import '@fontsource/oswald/700.css'
import '@fontsource/playfair-display/900.css'
import '@fontsource/russo-one/400.css'
import '@fontsource/unbounded/800.css'

const app = createApp(App)

app.use(createPinia())

app.mount('#app')
