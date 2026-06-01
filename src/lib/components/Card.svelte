<script lang="ts">
  let { current } = $props();
</script>

<div
  id={current.id}
  data-slug={current.slug}
  class="drag-card"
  style="left: {current.position.left}%; top: {current.position.top}%; width: {current.position.width}%; height: {current.position.height}%; z-index: 1;"
>
  <div class="drag-card__header" style="color: {current.color};">{current.title}</div>
  <div class="drag-card__content text-center" style="padding: 10px; display: flex; flex-direction: column; justify-content: center; gap: 8px;">
    <b style="font-size: 13px; color: {current.color};">{current.title}</b>
    <p style="font-size: 10px; line-height: 1.4; color: #3D352B; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; margin: 0;">
      {current.excerpt}
    </p>
    {#if current.link !== "#"}
      <a href={current.link} target="_blank" rel="noopener noreferrer" style="font-size: 11px; text-decoration: underline; color: {current.color}; margin-top: auto;">Découvrir</a>
    {/if}
  </div>
</div>
