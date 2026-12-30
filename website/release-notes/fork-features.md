<script setup lang="ts">
import { type DefaultTheme, useData, withBase } from 'vitepress';

import { slugify } from '../.vitepress/slugify.mjs';
import { FORK_PAGES, MANUAL_PATH } from '../hosted-guide/.vitepress/catalog.ts';

const { theme } = useData<DefaultTheme.Config>();
const manual = (theme.value.sidebar as Record<string, DefaultTheme.SidebarItem[]>)[MANUAL_PATH];
const groups = manual
  .map(({ text }) => ({ text, pages: FORK_PAGES.filter(({ group }) => group === text) }))
  .filter(({ pages }) => pages.length > 0);
</script>

# カスタマイズ

このページは、このサーバーで足したり変えたりした機能を、使う場面ごとに並べます。
機能の名前を押すと、その機能の使いかたのページへ移ります。

<template v-for="group in groups" :key="group.text">
  <h2 :id="slugify(group.text)" tabindex="-1">
    <span v-text="group.text"></span>
    <a class="header-anchor" :href="`#${slugify(group.text)}`" :aria-label="`Permalink to “${group.text}”`" v-text="'\u200b'"></a>
  </h2>
  <ul>
    <li v-for="page in group.pages" :key="page.link">
      <a :href="withBase(page.link)" v-text="page.text"></a>
    </li>
  </ul>
</template>
