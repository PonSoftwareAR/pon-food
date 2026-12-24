<template>
  <div class="min-h-screen bg-stone-50 flex flex-col">
    <AppHeader />

    <main class="flex-1 pb-36">
      <slot />
    </main>

    <AppFooter />
  </div>
</template>
