package com.example.flightservice.config;

import org.slf4j.Logger;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.cache.RedisCacheManagerBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.Cache;
import org.springframework.cache.annotation.CachingConfigurer;
import org.springframework.cache.interceptor.CacheErrorHandler;
import org.springframework.context.annotation.Configuration;

/**
 * Nếu Redis bị lỗi hoặc tắt thì chỉ ghi log và vẫn trả dữ liệu từ MySQL,
 * không để việc tìm chuyến bay bị hỏng theo.
 */
@Configuration
public class CacheConfig implements CachingConfigurer {

    // Giá so sánh được cache lâu hơn tìm chuyến (mặc định 6 giờ) để tiết kiệm lượt gọi API ngoài
    @Bean
    public RedisCacheManagerBuilderCustomizer priceCompareCacheTtl(
            @Value("${price-compare.cache-hours:6}") long cacheHours) {
        return builder -> builder.withCacheConfiguration("priceCompare",
                RedisCacheConfiguration.defaultCacheConfig().entryTtl(Duration.ofHours(cacheHours)));
    }

    private static final Logger log = LoggerFactory.getLogger(CacheConfig.class);

    @Override
    public CacheErrorHandler errorHandler() {
        return new CacheErrorHandler() {
            @Override
            public void handleCacheGetError(RuntimeException e, Cache cache, Object key) {
                log.warn("Redis lỗi khi đọc cache {}: {}", cache.getName(), e.getMessage());
            }

            @Override
            public void handleCachePutError(RuntimeException e, Cache cache, Object key, Object value) {
                log.warn("Redis lỗi khi ghi cache {}: {}", cache.getName(), e.getMessage());
            }

            @Override
            public void handleCacheEvictError(RuntimeException e, Cache cache, Object key) {
                log.warn("Redis lỗi khi xóa cache {}: {}", cache.getName(), e.getMessage());
            }

            @Override
            public void handleCacheClearError(RuntimeException e, Cache cache) {
                log.warn("Redis lỗi khi xóa toàn bộ cache {}: {}", cache.getName(), e.getMessage());
            }
        };
    }
}
