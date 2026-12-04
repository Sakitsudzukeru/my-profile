<script setup lang="ts">
import AppNav from './components/AppNav.vue'
import HeroSection from './components/HeroSection.vue'
import ProjectsSection from './components/projects/ProjectsSection.vue'
import GallerySection from './components/GallerySection.vue'
import SkillsSection from './components/SkillsSection.vue'
import ExperienceSection from './components/ExperienceSection.vue'
import AppFooter from './components/AppFooter.vue'
import SnowLayer from './components/SnowLayer.vue'
import { isWinter } from './content/season'
</script>

<template>
  <AppNav />
  <HeroSection />
  <ProjectsSection />
  <GallerySection />
  <SkillsSection />
  <ExperienceSection />
  <AppFooter />
  <SnowLayer v-if="isWinter" />
</template>
