import { Avatar, Button, Card, Input, List, Modal, Popconfirm, Select, Space, Table, Tabs, Tag, message } from 'antd';
import { useEffect, useState } from 'react';

const { TabPane } = Tabs;
const STATUS = ['Nháp', 'Đã đăng'];
const today = () => new Date().toISOString().slice(0, 10);
const shortText = (text = '') => text.replace(/[#*\n-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90) + '...';
const renderMd = (text = '') => text.replace(/^### (.*)$/gm, '<h3>$1</h3>').replace(/^## (.*)$/gm, '<h2>$1</h2>').replace(/^# (.*)$/gm, '<h1>$1</h1>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/^- (.*)$/gm, '<div>• $1</div>').replace(/\n/g, '<br/>');

type Author = { name: string; avatar: string; bio: string; skills: string; facebook?: string; github?: string };
type TagItem = { id: number; name: string };
type Post = { id: number; title: string; slug: string; content: string; image: string; tags: string[]; status: string; views: number; createdAt: string; author: string };

const AUTHORS: Author[] = [
	{ name: 'Dương Văn N', avatar: '/images/duong-van-n.jpg', bio: 'Sinh viên thích viết blog về du lịch, cuộc sống và công nghệ.', skills: 'ReactJS, UmiJS, Ant Design', facebook: 'https://www.facebook.com/11.iam', github: 'https://github.com/nguyendv11iam' },
	{ name: 'Lê Minh C', avatar: 'https://i.pravatar.cc/120?img=15', bio: 'Thích viết về quán cà phê, đời sống sinh viên và các mẹo nhỏ hằng ngày.', skills: 'Viết nội dung, chụp ảnh, review địa điểm' },
	{ name: 'Trần Thị B', avatar: '/images/tran-thi-b.jpg', bio: 'Yêu thích du lịch ngắn ngày, đọc sách và ghi lại trải nghiệm thực tế.', skills: 'Du lịch, đọc sách, viết cảm nhận' },
	{ name: 'Phạm Thu D', avatar: '/images/pham-thu-d.jpg', bio: 'Hay viết về ẩm thực, điểm đến cuối tuần và các gợi ý tiết kiệm cho sinh viên.', skills: 'Ẩm thực, lên lịch trình, tổng hợp kinh nghiệm' },
];

const MAIN_AUTHOR = AUTHORS[0].name;
const SEED_POSTS: Post[] = [
	{ id: 1, title: 'Du lịch Đà Lạt mùa hè', slug: 'du-lich-da-lat-mua-he', tags: ['Du lịch', 'Đà Lạt'], status: 'Đã đăng', createdAt: '2026-04-10', author: 'Dương Văn N', image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800', content: '# Đà Lạt\n- Trời mát\n- Nhiều quán cà phê đẹp\n\n**Nên đi buổi sáng** để chụp ảnh.', views: 12 },
	{ id: 2, title: 'Kinh nghiệm đi Hà Nội 2 ngày', slug: 'kinh-nghiem-di-ha-noi-2-ngay', tags: ['Du lịch', 'Hà Nội'], status: 'Đã đăng', createdAt: '2026-04-12', author: 'Trần Thị B', image: 'https://images.unsplash.com/photo-1528127269322-539801943592?w=800', content: '## Hà Nội\n- Hồ Gươm\n- Phố cổ\n- Bún chả\n\n**Chi phí vừa phải**.', views: 8 },
	{ id: 3, title: 'Check-in biển Đà Nẵng cuối tuần', slug: 'check-in-bien-da-nang-cuoi-tuan', tags: ['Du lịch', 'Biển'], status: 'Đã đăng', createdAt: '2026-04-13', author: 'Lê Minh C', image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800', content: '## Đà Nẵng\n- Biển Mỹ Khê\n- Cầu Rồng\n- Hải sản buổi tối', views: 15 },
	{ id: 4, title: 'Top món ngon ở Sài Gòn', slug: 'top-mon-ngon-o-sai-gon', tags: ['Ẩm thực', 'Sài Gòn'], status: 'Đã đăng', createdAt: '2026-04-14', author: 'Phạm Thu D', image: 'https://images.unsplash.com/photo-1498654896293-37aacf113fd9?w=800', content: '## Món ngon\n- Cơm tấm\n- Hủ tiếu\n- Bánh tráng trộn', views: 10 },
	{ id: 5, title: '5 mẹo viết blog dễ đọc hơn', slug: '5-meo-viet-blog-de-doc-hon', tags: ['Mẹo hay', 'Công nghệ'], status: 'Đã đăng', createdAt: '2026-04-15', author: 'Dương Văn N', image: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=800', content: '### Mẹo viết blog\n- Tiêu đề rõ ràng\n- Chia đoạn ngắn\n- Dùng ví dụ thực tế', views: 7 },
	{ id: 6, title: 'Lịch trình đi Huế 1 ngày', slug: 'lich-trinh-di-hue-1-ngay', tags: ['Du lịch', 'Huế'], status: 'Đã đăng', createdAt: '2026-04-16', author: 'Trần Thị B', image: 'https://images.unsplash.com/photo-1467269204594-9661b134dd2b?w=800', content: '## Huế\n- Đại Nội\n- Chùa Thiên Mụ\n- Bún bò Huế', views: 6 },
	{ id: 7, title: 'Review quán cà phê yên tĩnh', slug: 'review-quan-ca-phe-yen-tinh', tags: ['Đời sống', 'Đà Lạt'], status: 'Đã đăng', createdAt: '2026-04-17', author: 'Lê Minh C', image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800', content: '### Cà phê\n- Không gian yên tĩnh\n- Nhạc nhẹ\n- Hợp học bài', views: 9 },
	{ id: 8, title: 'Một ngày ở biển Phú Quốc', slug: 'mot-ngay-o-bien-phu-quoc', tags: ['Du lịch', 'Biển'], status: 'Đã đăng', createdAt: '2026-04-18', author: 'Phạm Thu D', image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800', content: '## Phú Quốc\n- Tắm biển sáng\n- Ăn hải sản\n- Ngắm hoàng hôn', views: 11 },
	{ id: 9, title: 'Mẹo chụp ảnh bằng điện thoại', slug: 'meo-chup-anh-bang-dien-thoai', tags: ['Mẹo hay', 'Công nghệ'], status: 'Đã đăng', createdAt: '2026-04-19', author: 'Dương Văn N', image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=800', content: '### Chụp ảnh\n- Canh sáng\n- Giữ máy chắc\n- Chụp nhiều góc', views: 13 },
	{ id: 10, title: 'Gợi ý đọc sách cuối tuần', slug: 'goi-y-doc-sach-cuoi-tuan', tags: ['Đời sống', 'Sách'], status: 'Đã đăng', createdAt: '2026-04-20', author: 'Trần Thị B', image: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800', content: '## Sách nên đọc\n- Sách kỹ năng\n- Sách du lịch\n- Sách tản văn', views: 5 },
	{ id: 11, title: 'Checklist chuẩn bị đi biển', slug: 'checklist-chuan-bi-di-bien', tags: ['Mẹo hay', 'Biển'], status: 'Nháp', createdAt: '2026-04-21', author: 'Lê Minh C', image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800', content: '### Checklist\n- Kem chống nắng\n- Kính mát\n- Quần áo mỏng', views: 3 },
	{ id: 12, title: 'Nhật ký chuyến đi Ninh Bình', slug: 'nhat-ky-chuyen-di-ninh-binh', tags: ['Du lịch', 'Ninh Bình'], status: 'Nháp', createdAt: '2026-04-22', author: 'Phạm Thu D', image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=800', content: '## Ninh Bình\n- Tràng An\n- Hang Múa\n- Cố đô Hoa Lư', views: 2 },
];

const makeTags = (posts: Post[]) => [...new Set(posts.flatMap((item) => item.tags))].map((name, i) => ({ id: i + 1, name }));
const emptyPost = (): Post => ({ id: 0, title: '', slug: '', content: '', image: '', tags: [], status: STATUS[0], views: 0, createdAt: today(), author: MAIN_AUTHOR });

const BlogCaNhan = () => {
	const [posts, setPosts] = useState(SEED_POSTS);
	const [tags, setTags] = useState<TagItem[]>(makeTags(SEED_POSTS));
	const [tab, setTab] = useState('home');
	const [search, setSearch] = useState('');
	const [homeKey, setHomeKey] = useState('');
	const [activeTag, setActiveTag] = useState('');
	const [detailId, setDetailId] = useState(0);
	const [postKey, setPostKey] = useState('');
	const [postStatus, setPostStatus] = useState('');
	const [postForm, setPostForm] = useState<Post | null>(null);
	const [tagForm, setTagForm] = useState<TagItem | null>(null);

	useEffect(() => {
		const timer = setTimeout(() => setHomeKey(search), 300);
		return () => clearTimeout(timer);
	}, [search]);

	const currentPost = posts.find((item) => item.id === detailId);
	const homePosts = posts.filter((item) => item.status === 'Đã đăng' && (!homeKey || `${item.title} ${shortText(item.content)}`.toLowerCase().includes(homeKey.toLowerCase())) && (!activeTag || item.tags.includes(activeTag)));
	const relatedPosts = currentPost ? posts.filter((item) => item.status === 'Đã đăng' && item.id !== currentPost.id && item.tags.some((tag) => currentPost.tags.includes(tag))).slice(0, 4) : [];
	const postRows = posts.filter((item) => (!postKey || item.title.toLowerCase().includes(postKey.toLowerCase())) && (!postStatus || item.status === postStatus));
	const tagRows = tags.map((item) => ({ ...item, count: posts.filter((post) => post.tags.includes(item.name)).length }));
	const setPostValue = (key: keyof Post, value: string | string[] | number) => setPostForm((prev) => (prev ? { ...prev, [key]: value } : prev));

	const openDetail = (id: number) => {
		setPosts((prev) => prev.map((item) => (item.id === id ? { ...item, views: item.views + 1 } : item)));
		setDetailId(id);
		setTab('detail');
	};

	const savePost = () => {
		if (!postForm) return;
		const title = postForm.title.trim();
		const slug = postForm.slug.trim();
		const content = postForm.content.trim();
		if (!title || !slug || !content) {
			message.warning('Vui lòng nhập đủ tiêu đề, slug, nội dung');
			return;
		}
		const next = { ...postForm, title, slug, content };
		setPosts((prev) => (postForm.id ? prev.map((item) => (item.id === postForm.id ? next : item)) : [{ ...next, id: Date.now() }, ...prev]));
		setPostForm(null);
		message.success(postForm.id ? 'Cập nhật bài viết thành công' : 'Thêm bài viết thành công');
	};

	const saveTag = () => {
		if (!tagForm) return;
		const name = tagForm.name.trim();
		if (!name) {
			message.warning('Vui lòng nhập tên thẻ');
			return;
		}
		if (tags.some((item) => item.name.toLowerCase() === name.toLowerCase() && item.id !== tagForm.id)) {
			message.warning('Tên thẻ đã tồn tại');
			return;
		}
		if (tagForm.id) {
			const old = tags.find((item) => item.id === tagForm.id)?.name || '';
			setTags((prev) => prev.map((item) => (item.id === tagForm.id ? { ...item, name } : item)));
			setPosts((prev) => prev.map((item) => ({ ...item, tags: item.tags.map((tag) => (tag === old ? name : tag)) })));
		} else setTags((prev) => [{ id: Date.now(), name }, ...prev]);
		setTagForm(null);
		message.success(tagForm.id ? 'Cập nhật thẻ thành công' : 'Thêm thẻ thành công');
	};

	return (
		<div>
			<Tabs activeKey={tab} onChange={setTab}>
				<TabPane tab="Trang chủ" key="home">
					<Space wrap style={{ marginBottom: 16 }}>
						<Input placeholder="Tìm bài viết..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 250 }} />
						{activeTag ? <Button onClick={() => setActiveTag('')}>Bỏ lọc: {activeTag}</Button> : null}
					</Space>
					<List
						grid={{ gutter: 16, xs: 1, sm: 2, md: 3 }}
						pagination={{ pageSize: 9 }}
						dataSource={homePosts}
						renderItem={(item) => (
							<List.Item>
								<Card cover={<img src={item.image} alt={item.title} style={{ height: 180, objectFit: 'cover' }} />} actions={[<a key="view" onClick={() => openDetail(item.id)}>Xem chi tiết</a>]}>
									<Card.Meta title={item.title} description={shortText(item.content)} />
									<div style={{ marginTop: 8 }}>{item.createdAt} - {item.author}</div>
									<div style={{ marginTop: 8 }}>{item.tags.map((tag) => <Tag key={tag} onClick={() => setActiveTag(tag)}>{tag}</Tag>)}</div>
								</Card>
							</List.Item>
						)}
					/>
				</TabPane>

				<TabPane tab="Chi tiết bài viết" key="detail">
					{currentPost ? (
						<>
							<Button style={{ marginBottom: 16 }} onClick={() => setTab('home')}>Quay lại danh sách</Button>
							<Card cover={<img src={currentPost.image} alt={currentPost.title} style={{ maxHeight: 320, objectFit: 'cover' }} />}>
								<h1>{currentPost.title}</h1>
								<div>{currentPost.author} - {currentPost.createdAt} - {currentPost.views} lượt xem</div>
								<div style={{ margin: '12px 0' }}>{currentPost.tags.map((tag) => <Tag key={tag}>{tag}</Tag>)}</div>
								<div dangerouslySetInnerHTML={{ __html: renderMd(currentPost.content) }} />
							</Card>
							<Card title="Bài viết liên quan" style={{ marginTop: 16 }}>
								<List dataSource={relatedPosts} renderItem={(item) => <List.Item actions={[<a key="more" onClick={() => openDetail(item.id)}>Xem</a>]}>{item.title}</List.Item>} />
							</Card>
						</>
					) : <Card>Hãy chọn một bài viết ở Trang chủ để xem chi tiết.</Card>}
				</TabPane>

				<TabPane tab="Giới thiệu" key="about">
					<List grid={{ gutter: 16, xs: 1, md: 2 }} dataSource={AUTHORS} renderItem={(item) => (
						<List.Item>
							<Card><Space align="start"><Avatar size={84} src={item.avatar} /><div><h3>{item.name}</h3><div>{item.bio}</div><div>Kỹ năng: {item.skills}</div>{item.facebook ? <div><a href={item.facebook} target="_blank" rel="noreferrer">Facebook</a></div> : null}{item.github ? <div><a href={item.github} target="_blank" rel="noreferrer">Github</a></div> : null}</div></Space></Card>
						</List.Item>
					)} />
				</TabPane>

				<TabPane tab="Quản lý bài viết" key="posts">
					<Space wrap style={{ marginBottom: 16 }}>
						<Input placeholder="Tìm theo tiêu đề" value={postKey} onChange={(e) => setPostKey(e.target.value)} style={{ width: 220 }} />
						<Select allowClear placeholder="Lọc trạng thái" value={postStatus || undefined} onChange={(value) => setPostStatus(value || '')} style={{ width: 180 }} options={STATUS.map((item) => ({ value: item, label: item }))} />
						<Button type="primary" onClick={() => setPostForm(emptyPost())}>Thêm bài viết</Button>
					</Space>
					<Table
						rowKey="id"
						pagination={{ pageSize: 5 }}
						dataSource={postRows}
						columns={[
							{ title: 'Tiêu đề', dataIndex: 'title' },
							{ title: 'Trạng thái', dataIndex: 'status' },
							{ title: 'Thẻ', dataIndex: 'tags', render: (value) => value.map((tag: string) => <Tag key={tag}>{tag}</Tag>) },
							{ title: 'Lượt xem', dataIndex: 'views' },
							{ title: 'Ngày tạo', dataIndex: 'createdAt' },
							{
								title: 'Thao tác',
								render: (_, item) => (
									<Space>
										<a onClick={() => setPostForm({ ...item })}>Sửa</a>
										<Popconfirm title="Bạn có chắc muốn xóa bài viết này?" onConfirm={() => { setPosts((prev) => prev.filter((post) => post.id !== item.id)); message.success('Xóa bài viết thành công'); }}>
											<a>Xóa</a>
										</Popconfirm>
									</Space>
								),
							},
						]}
					/>
				</TabPane>

				<TabPane tab="Quản lý thẻ" key="tags">
					<Button type="primary" style={{ marginBottom: 16 }} onClick={() => setTagForm({ id: 0, name: '' })}>Thêm thẻ</Button>
					<Table
						rowKey="id"
						pagination={false}
						dataSource={tagRows}
						columns={[
							{ title: 'Tên thẻ', dataIndex: 'name' },
							{ title: 'Số bài viết', dataIndex: 'count' },
							{
								title: 'Thao tác',
								render: (_, item) => (
									<Space>
										<a onClick={() => setTagForm({ id: item.id, name: item.name })}>Sửa</a>
										<Popconfirm title="Bạn có chắc muốn xóa thẻ này?" onConfirm={() => { setTags((prev) => prev.filter((tag) => tag.id !== item.id)); setPosts((prev) => prev.map((post) => ({ ...post, tags: post.tags.filter((tag) => tag !== item.name) }))); message.success('Xóa thẻ thành công'); }}>
											<a>Xóa</a>
										</Popconfirm>
									</Space>
								),
							},
						]}
					/>
				</TabPane>
			</Tabs>

			<Modal visible={!!postForm} title={postForm?.id ? 'Sửa bài viết' : 'Thêm bài viết'} onOk={savePost} onCancel={() => setPostForm(null)}>
				<Space direction="vertical" style={{ width: '100%' }}>
					<Input placeholder="Tiêu đề" value={postForm?.title || ''} onChange={(e) => setPostValue('title', e.target.value)} />
					<Input placeholder="Slug" value={postForm?.slug || ''} onChange={(e) => setPostValue('slug', e.target.value)} />
					<Input placeholder="Ảnh đại diện (URL)" value={postForm?.image || ''} onChange={(e) => setPostValue('image', e.target.value)} />
					<Select mode="multiple" placeholder="Thẻ" value={postForm?.tags || []} onChange={(value) => setPostValue('tags', value)} options={tags.map((item) => ({ value: item.name, label: item.name }))} />
					<Select value={postForm?.status || STATUS[0]} onChange={(value) => setPostValue('status', value)} options={STATUS.map((item) => ({ value: item, label: item }))} />
					<Input.TextArea rows={6} placeholder="Nội dung" value={postForm?.content || ''} onChange={(e) => setPostValue('content', e.target.value)} />
				</Space>
			</Modal>

			<Modal visible={!!tagForm} title={tagForm?.id ? 'Sửa thẻ' : 'Thêm thẻ'} onOk={saveTag} onCancel={() => setTagForm(null)}><Input placeholder="Tên thẻ" value={tagForm?.name || ''} onChange={(e) => setTagForm((prev) => ({ id: prev?.id || 0, name: e.target.value }))} /></Modal>
		</div>
	);
};

export default BlogCaNhan;
