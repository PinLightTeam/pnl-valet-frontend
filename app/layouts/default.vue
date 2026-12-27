<script setup lang="ts">
import Shell from '~/components/03.layouts/Shell'
import { useInit } from '~/components/06.app'

useInit()
</script>

<template>
  <shell>
    <slot />
  </shell>
</template>
