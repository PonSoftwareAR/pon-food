<template>
  <div class="min-h-screen bg-stone-50 flex flex-col">
    <AppHeader />

    <main class="flex-1">
      <slot />
    </main>

    <AppFooter />

    <CartBar />
  </div>
</template>
