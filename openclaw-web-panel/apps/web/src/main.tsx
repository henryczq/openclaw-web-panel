import React from 'react';
import ReactDOM from 'react-dom/client';
import 'antd/dist/reset.css';
import { HttpAdminClient } from '@openclaw-web-panel/admin-client';
import { AdminApp } from '@openclaw-web-panel/admin-ui';
import './styles/global.css';

const client = new HttpAdminClient('/api');

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <AdminApp client={client} />
  </React.StrictMode>,
);
