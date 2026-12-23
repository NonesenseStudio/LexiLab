<script setup lang="ts">
import { NConfigProvider, NMessageProvider, zhCN, dateZhCN, type GlobalThemeOverrides } from 'naive-ui'
const theme: GlobalThemeOverrides = {
  common: { primaryColor: '#345f91', primaryColorHover: '#4675aa', primaryColorPressed: '#274c78', primaryColorSuppl: '#345f91', borderRadius: '10px', fontFamily: 'Inter, "Microsoft YaHei", system-ui, sans-serif' },
  Button: { borderRadiusMedium: '9px', heightMedium: '38px' },
  Input: { borderRadius: '9px' },
}
</script>
<template><n-config-provider :theme-overrides="theme" :locale="zhCN" :date-locale="dateZhCN"><n-message-provider><router-view /></n-message-provider></n-config-provider></template>
